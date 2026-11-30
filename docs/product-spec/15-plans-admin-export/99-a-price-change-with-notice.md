# 15.99 A price change with notice

Header: repo read at branch head `9279bc82` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns what happens when we change a plan's price: who keeps the old price, how long the notice runs, and what a workspace can do before the new price bites. Changes to limits and entitlements are `10-limit-changes-and-grandfathering.md`; starting a subscription is `72-starting-a-paid-subscription.md`.

Read in the tree before writing:

- `07-billing-hygiene-and-support.md` (BIL family) for the billing state machine
- `76-a-renewal-reminder-before-the-charge.md` (RNM family) for the mail discipline

### PCN-001 A price rise applies only after a stated notice period, and the current period is never repriced

- **Parent / sub-features:** BIL-001. Children PCN-001.1 (notice), PCN-001.2 (application).
- **What it does:** When a plan's price changes, existing subscribers are told before their next renewal at the new price, with the date, the old price and the new price, and every charge until that date is at the old price.
- **Rules and edge cases:**
  - 1. The notice period is a stated number of days, and the first affected renewal is the first one after notice plus period, because a renewal that lands inside the notice charges the old price. `[unverified]` the exact period length; it is a policy constant, not per-customer.
  - 2. The notice goes to the billing contacts (16's family) in the billing-mail language (MLL-001), with the plan, old price, new price, effective date and the cancellation link, and it is a billing mail, not marketing, so no unsubscribe link hides the content.
  - 3. The price on the upgrade screen changes for new subscriptions at announcement, while existing subscribers keep the old price until their first post-notice renewal, and both prices are visible in the notice to keep that plain.
  - 4. An annual plan's new price applies at its next annual renewal, not mid-year, because the year was bought at a price.
  - 5. A workspace that cancels during the notice and later resubscribes pays the new price; the old price is not a lifetime voucher, and the notice says so.
  - 6. A price drop applies at the next renewal automatically, and the notice for a drop is the same mail with the same fields, because good news also deserves a record.
  - 7. Standing discounts (69's family) and promo pricing (67's family) are unaffected: the discount applies to whatever price is current for that workspace.
  - 8. The renewal reminder (RNM-001) in the notice period names the new price when it differs, so the reminder never surprises.
  - 9. The change is audited on our side (who announced, when, which plans), and each workspace's notice send is recorded, because "we were never told" must be answerable with a row.
  - 10. A test walks a workspace from announcement through the boundary renewal and asserts the old price before and the new price after.
- **Data:** `plan_price_changes(id, plan_id, old_price, new_price, currency, announced_at, effective_after_notice)` (`new`, migration placeholder 083); the per-workspace notice send recorded on the billing mail log.
- **API and events:** events `billing.price_change.announced` and per-workspace `billing.price_change.applied` (PRM-040's trail).
- **UI:** the billing screen shows the upcoming price with its effective date during the notice period.
- **Repo placement:** the pricing-effective-date resolution next to `packages/core/src/billing/` (`new` module); the notice in the billing mail pipeline.
- **Dependencies:** BIL-001, RNM-001, MLL-001, the families of 16, 67, 69, 72.
- **Acceptance:**
  - [ ] No charge before the effective date uses the new price for existing subscribers.
  - [ ] The notice carries the stated fields and its send is recorded.
  - [ ] Discounts and promos compose with the current price.
- **Test plan:** a boundary-renewal test; an annual-plan test; a cancel-and-return test; a notice-record test.
- **Sources:** our design; consumer-protection expectations for subscription price changes are the driver, `[unverified]` per jurisdiction.
- **Baseline:** [ ] verify where plan prices are stored today so the effective-date resolution reads one source.
- **Arabic and RTL:** the notice is a full Arabic billing mail per MLL-001, with prices in the workspace's billing currency format.

### PCN-002 The upcoming price is visible on the billing screen for the whole notice period

- **Parent / sub-features:** PCN-001.
- **What it does:** From announcement to application, the billing screen shows "your price changes to X on <date>" so the mail is not the only place the news lives.
- **Rules and edge cases:**
  - 1. The line names the plan, the new price and the effective date, and links to the notice mail's content, because a banner without the details is anxiety without information.
  - 2. The line disappears after the first charge at the new price, replaced by the ordinary plan line.
  - 3. Members who are not billing contacts do not see the line, matching the invoice-visibility rules (IVL-001's family).
  - 4. A workspace with a cancellation already scheduled sees the line until the cancellation takes effect, because the price would have applied had they stayed.
- **Data:** none new; the screen reads the price-change row.
- **API and events:** none.
- **UI:** the billing screen line as stated.
- **Repo placement:** the billing screen component (`new` partial).
- **Dependencies:** PCN-001; IVL-001's visibility rules.
- **Acceptance:**
  - [ ] The line shows exactly through the notice period, to billing roles only.
- **Test plan:** a visibility-window test; a role test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the line is a full localized sentence with the date in the billing timezone.
