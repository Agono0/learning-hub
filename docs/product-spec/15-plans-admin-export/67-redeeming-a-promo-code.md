# 15.67 Redeeming a promo code

Header: repo read at branch head `0f17ddb2` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the promo code: a stated discount or free period, redeemed at subscribe time, with honest renewal and a recorded trail. Plans and prices live in PLN-005's family; the quote path is 65's file; invoices are BIL-001's family; the audit view is PRM-040.

Read in the tree before writing:

- No price is written here: the plan rules are `02-entitlements-and-plan-limits.md` (ENT-001's family), and this file only attaches a stated reduction to whatever the plan says.
- BIL-001's same-numbers rule binds hardest here: the price after the code is the price the customer sees before they confirm, and the invoice must match it to the digit.
- There is no billing provider integration in the tree, so code issuance is a stated mechanism, never an implied marketing dashboard.

### PCM-001 A promo code is a stated offer with stated limits, redeemed on the subscribe screen before confirmation

- **Parent / sub-features:** root of 15.67. Children PCM-002 (what a redeemed code changes), PCM-003 (issuing and revoking codes).
- **What it does:** The customer types a code on the subscribe or plan-change screen; the app validates it against the code's stated rules and shows the resulting price before the customer confirms.
- **Rules and edge cases:**
  - 1. A code declares its offer (a stated percent, a stated fixed amount, or a stated free period), its eligible plans, its expiry, and its per-customer and total redemption limits, because a code whose terms live in someone's head is a promise the product cannot keep.
  - 2. Validation runs at entry and again at confirmation: expired, ineligible-plan, limit-exhausted and unknown codes each fail with their own stated reason, because "invalid code" sends the customer hunting for a fault they cannot see.
  - 3. The price after the code is shown on the screen before confirmation, with the pre-code price beside it, per BIL-001's same-numbers rule, because a discount discovered only on the invoice is a trick even when it favors the customer.
  - 4. One code per subscription at a time: entering a second code replaces the first with the change shown, never stacks, because stacking rules nobody wrote down end in arguments the ledger cannot settle.
  - 5. A code never changes the entitlement set itself, only the price or the period, per ENT-002's rule that the plan resolves to its set, because a discount that quietly unlocks features is a plan change wearing a costume.
  - 6. A test redeems a valid code and asserts the shown price before and after.
  - 7. A test asserts each failure class's stated reason.
  - 8. A test enters a second code and asserts replacement with the change shown.
- **Data:** `promo_codes(code, offer_kind, offer_value, eligible_plans, expires_at, max_redemptions, per_customer_limit, state, created_by, created_at)` and `promo_redemptions(code, workspace_id, subscription_id, redeemed_at)` (`new` tables, migration number placeholder).
- **API and events:** the subscribe and plan-change write path. Events `promo.redeemed`, `promo.rejected`.
- **UI:** the code input with its result on the subscribe screen, the pre-confirmation price panel.
- **Repo placement:** core `packages/core/src/billing/promo-codes.ts` (`new`), tests (`new`).
- **Dependencies:** ENT-001, ENT-002, BIL-001, PLN-005.
- **Acceptance:**
  - [ ] Terms declared on the code, not in someone's head.
  - [ ] Per-class failure reasons.
  - [ ] Price shown before confirmation.
  - [ ] No stacking, no entitlement changes.
- **Test plan:** a redemption test; a failure-class test; a replacement test.
- **Sources:** our design.
- **Baseline:** `[ ]` no promo mechanism exists.
- **Arabic and RTL:** The failure reasons and price panel are translated, amounts formatted per BIL-003, and the code itself stays Latin exactly as issued.

### PCM-002 A redeemed code shows on every invoice it touches and ends exactly as stated, with renewal at the true price named in advance

- **Parent / sub-features:** PCM-001. Children PCM-002.1 (the discounted period), PCM-002.2 (the end of the offer).
- **What it does:** While the offer runs, every invoice names the code and shows the gross amount, the discount and the net; when the offer ends, the upcoming renewal states the true price before it charges.
- **Rules and edge cases:**
  - 1. Every discounted invoice line names the code and shows gross, discount and net as three stated figures, per BIL-001's same-numbers rule and CEX-001's ledger shape, because a net-only invoice makes the books and the customer's memory disagree about what things cost.
  - 2. A free-period code runs its stated period and no more; the first paid invoice after it is a normal invoice with its normal number, because "free for three months" that silently becomes four is a billing bug wearing a gift's clothes.
  - 3. The renewal after a discount ends shows the true upcoming price on the subscription screen one period ahead, per CNL-002's visible-end discipline, because the honest moment to learn the real price is before the charge, not on it.
  - 4. Removing the code mid-run is allowed and stated: the remaining discounted invoices stay as issued, and the next invoice is at the true price, per INR-002's rule that issued documents never change.
  - 5. The ledger carries gross, discount and net on every affected row, so the export (CEX-001's family) reconciles without a side spreadsheet.
  - 6. A test runs a discounted period and asserts the three figures on each invoice.
  - 7. A test ends a free period and asserts the first paid invoice and the advance renewal notice.
  - 8. A test removes a code mid-run and asserts issued invoices are untouched.
- **Data:** the redemption row (PCM-001); invoice lines carry `promo_code, gross, discount, net` (`new` columns, nullable).
- **API and events:** the billing read and write paths. Event `promo.offer_ended`.
- **UI:** the invoice lines, the subscription screen's upcoming-price panel.
- **Repo placement:** core `packages/core/src/billing/promo-codes.ts` (`new`), invoice shaping beside BIL-001's family, tests (`new`).
- **Dependencies:** PCM-001, BIL-001, INR-002, CEX-001, CNL-002.
- **Acceptance:**
  - [ ] Three figures on every discounted invoice.
  - [ ] Free periods end on the stated day.
  - [ ] True renewal price shown a period ahead.
  - [ ] Issued invoices never change.
- **Test plan:** a discounted-period test; a free-period-end test; a mid-run removal test.
- **Sources:** our design.
- **Baseline:** `[ ]` no discounted invoicing exists.
- **Arabic and RTL:** The three figures are labeled in the workspace language and formatted per BIL-003, with the code shown Latin.

### PCM-003 Codes are issued and revoked as recorded acts, and a used code is history, never editable

- **Parent / sub-features:** PCM-001. Children PCM-003.1 (issuance), PCM-003.2 (revocation).
- **What it does:** The team issues codes with their full terms and can revoke an unused code; every issuance and revocation writes the audit view, and a code with redemptions can never be edited or deleted.
- **Rules and edge cases:**
  - 1. Issuance requires every term of PCM-001 rule 1 filled, by a named team member, with the audit view (PRM-040) recording actor and time, because a discount is money given away and the giver must be on the record.
  - 2. The code string is generated unguessable by default with an optional human-typed override, because "WELCOME10" is shared the day it ships and the issuer should choose that knowingly.
  - 3. Revoking an unused code ends it immediately with the reason recorded; redeeming a revoked code fails with its own stated reason, because a killed offer that still works is a leak.
  - 4. A code with at least one redemption can never be edited, re-opened or deleted: its terms are frozen as the redemptions experienced them, per the ledger's history discipline, because changing terms after the fact rewrites a deal already struck.
  - 5. The redemption list per code shows workspace and time, never more, per SUP-001's discipline, because a marketing question does not justify a browsing session through customer data.
  - 6. A test issues, revokes and asserts the redemption failure with its stated reason.
  - 7. A test tries to edit a redeemed code and asserts the refusal.
- **Data:** the code and redemption tables (PCM-001).
- **API and events:** the admin write path. Events `promo.issued`, `promo.revoked`.
- **UI:** the team screen for codes with issuance, revocation and the redemption list.
- **Repo placement:** core `packages/core/src/billing/promo-codes.ts` (`new`), tests (`new`).
- **Dependencies:** PCM-001, PCM-002, PRM-040, SUP-001.
- **Acceptance:**
  - [ ] Issuance is complete and audited.
  - [ ] Revocation works before use, fails after with a reason.
  - [ ] Redeemed codes are frozen history.
- **Test plan:** an issuance-revocation test; a frozen-code test.
- **Sources:** our design.
- **Baseline:** `[ ]` no code administration exists.
- **Arabic and RTL:** The team screen is translated; codes and amounts render per their own rules.
