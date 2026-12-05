# 15.79 A payment link on an open invoice

Header: repo read at branch head `52520c40` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the "pay now" path on an invoice that was not auto-charged: a link the recipient opens to pay. Open invoices and their states are 58's file (IDO-001's family); hand settlement is 64's file (MKP-001's family); the payment method rules are PMT-001's family.

Read in the tree before writing:

- IDO-001 derives the payment state from facts; the payment link is how a fact gets made when no stored method exists or the charge needs a human. The provider seam is stated, never implied.

### PLK-001 An open invoice carries a provider-hosted payment link that pays exactly that invoice

- **Parent / sub-features:** root of 15.79. Children PLK-002 (the link's life), PLK-003 (what paying sets in motion).
- **What it does:** The invoice screen and its mail carry a link to the provider's payment page for that exact invoice and amount; paying there settles the invoice through the ordinary confirmation path.
- **Rules and edge cases:**
  - 1. The link is created by the provider for this invoice's exact amount and currency, never a generic pay page, because a link where the customer types the amount is a mismatch generator with a receipt.
  - 2. The payment page is the provider's, per PMT-001's rule that card handling lives there, because we never touch card numbers on any surface.
  - 3. The link is shown on the invoice screen and included in the invoice mail (INR-001's family) when the invoice is unpaid, because the recipient who cannot pay from the email they opened will not go hunting.
  - 4. The link is never shown for settled, void (VOD-001's family) or credited-zero invoices, because a payable-looking link on a closed invoice collects money that is not owed.
  - 5. A test opens an unpaid invoice and asserts the link, its amount binding and its absence after settlement.
  - 6. A test asserts the link never appears on void or settled invoices.
- **Data:** `invoices.payment_link_url, invoices.payment_link_created_at` (`new` columns, nullable, migration placeholder).
- **API and events:** the provider seam. No new events at creation.
- **UI:** the pay action on the invoice screen and in the mail.
- **Repo placement:** core `packages/core/src/billing/payment-links.ts` (`new`), tests (`new`).
- **Dependencies:** IDO-001, PMT-001, INR-001, VOD-001.
- **Acceptance:**
  - [ ] Provider-hosted, amount-bound.
  - [ ] Present on unpaid invoices only.
  - [ ] In the screen and the mail.
- **Test plan:** a binding test; an absence test.
- **Sources:** our design.
- **Baseline:** `[ ]` no payment link exists.
- **Arabic and RTL:** The pay action is translated; the provider's page is the provider's.

### PLK-002 The link expires and rotates on stated rules, and an old link never pays the wrong amount

- **Parent / sub-features:** PLK-001. Children PLK-002.1 (expiry), PLK-002.2 (rotation).
- **What it does:** The link carries a stated lifetime; a correction that changes the amount (CRN-001's family) or a void retires the link at once, and the invoice screen always shows the current state.
- **Rules and edge cases:**
  - 1. The link's lifetime is stated at creation and shown beside it, because a link that dies silently turns "I paid" into "the page said expired" at the worst moment.
  - 2. A correction changing the amount retires the old link and issues a new one for the corrected amount, per CRN-001's document discipline, because a live link to the old amount is the old invoice still collecting.
  - 3. A void retires the link immediately, per VOD-002's state effects, because a payable link on a voided invoice is a debt collector for a debt that no longer exists.
  - 4. An expired or retired link opens a page that says so and points at the workspace's stated contact, per PMT-003's never-invent rule, because a dead end with no explanation reads as a scam even when it is hygiene.
  - 5. A test corrects the amount and asserts the old link retires and the new one binds the new amount.
  - 6. A test voids and asserts immediate retirement.
- **Data:** the link columns (PLK-001) plus a retired state.
- **API and events:** the provider seam. Event `invoice.payment_link_retired`.
- **UI:** the link state on the invoice screen.
- **Repo placement:** core `packages/core/src/billing/payment-links.ts` (`new`), tests (`new`).
- **Dependencies:** PLK-001, CRN-001, VOD-002, PMT-003.
- **Acceptance:**
  - [ ] Stated, visible lifetime.
  - [ ] Corrections and voids retire it.
  - [ ] Dead links explain themselves.
- **Test plan:** a correction test; a void test.
- **Sources:** our design.
- **Baseline:** `[ ]` no link lifecycle exists.
- **Arabic and RTL:** The state words are translated.

### PLK-003 A completed payment settles the invoice through the ordinary path, with one receipt and no double charge

- **Parent / sub-features:** PLK-001. Children PLK-003.1 (the settlement), PLK-003.2 (the races).
- **What it does:** The provider's payment confirmation settles the invoice exactly as an auto-charge would: state, ledger, receipt and plan effects all ride the ordinary paths.
- **Rules and edge cases:**
  - 1. Settlement arrives through the provider's confirmed event, idempotent, per PDS-002's activation discipline, because a webhook delivered twice must still mean one payment.
  - 2. The invoice moves to paid with the payment's facts, the ledger appends the payment row (CEX-001's family) and the receipt mail goes once, per the ordinary paths, because a link payment is a normal payment that happened to start from a link.
  - 3. A race with a hand settlement (MKP-001's family) or a concurrent auto-charge surfaces the reconciliation note per MKP-001 rule 5, because two payments for one invoice is a refund conversation (RFD-001's family), and the screen must start it honestly.
  - 4. The link retires the moment the invoice is paid, per PLK-002's discipline, because a working pay link on a paid invoice is a double-charge invitation.
  - 5. A test pays through the link and asserts the ordinary settlement end to end.
  - 6. A test races a hand settlement and asserts the reconciliation note.
- **Data:** the invoice's payment facts; the ledger row.
- **API and events:** the provider webhook seam. Events `invoice.paid` with the link as the stated origin.
- **UI:** the paid state and the receipt.
- **Repo placement:** core `packages/core/src/billing/payment-links.ts` (`new`), the webhook seam, tests (`new`).
- **Dependencies:** PLK-001, PLK-002, IDO-001, CEX-001, MKP-001, RFD-001.
- **Acceptance:**
  - [ ] Idempotent settlement.
  - [ ] Ordinary state, ledger and receipt.
  - [ ] Races surface honestly.
  - [ ] The link retires on payment.
- **Test plan:** an end-to-end test; a race test.
- **Sources:** our design.
- **Baseline:** `[ ]` no link settlement exists.
- **Arabic and RTL:** The receipt and states are translated per the invoice's language (INL-001).
