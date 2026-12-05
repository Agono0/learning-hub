# 15.16 Billing contact and tax details

**Status:** reachable - `apps/web/src/components/BillingTaxPanel.tsx` exists and the import graph reaches it; `packages/core/tests/billing-contacts.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `9e62f2cc` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the administrative side of billing that is not the invoice's content: who is the billing contact, where invoices go, and what tax details an invoice carries. Invoice lines and the app/provider number agreement are `07-billing-hygiene-and-support.md` (BIL-001); currency and billing timezone are BIL-003; a failed payment is BIL-004; the plan rules are `02-entitlements-and-plan-limits.md`.

Read in the tree before writing:

- `packages/db/src/schema.ts` has the invoice and invoice-line tables (migration 555), no billing-contact table, and no tax table at all - tax details are vault class and never get one (see BCT-002). There is no billing provider integration in the tree. Entries that still need a table are `[ ]` new with a migration placeholder.
- The vault rule this file follows: a fact that identifies a person's money is sealed with the vault key and lives only in the private vault item, so no query, export or support path can derive it from a row. Tax identifiers and a billing contact's address are that kind of fact.
- No price, rate or threshold is stated anywhere in this file (PLN-005 keeps prices out of the spec); the entries describe who is told and what is recorded, not what is charged.
- `packages/core/src/notification-center/` is the delivery path an invoice notice goes through, and it is where a billing contact's own notification settings apply.

### BCT-001 A workspace names a billing contact, and only that person is billed to

- **Parent / sub-features:** root of 15.16. Children BCT-002 (tax details), BCT-003 (where invoices go).
- **What it does:** The owner names who handles billing, that person receives the money-related notices, and being a member does not make someone a billing contact.
- **Rules and edge cases:**
  - 1. A workspace has one billing contact and an optional second, and both are named people with a verified address, not a free-text mailbox nobody owns.
  - 2. The billing contact can be a member or someone outside the workspace; an outside contact gets billing notices and nothing else, and has no access to workspace content.
  - 3. Being an admin or a member never implies billing contact, and the billing screen states who currently holds it in one line.
  - 4. Only the owner changes the billing contact, and the change is recorded in the audit log (ADX-005) with who made it.
  - 5. When the owner leaves or is removed, the billing contact stays and the workspace is flagged as having no owner (ADX-004), rather than silently billing a removed person.
  - 6. A billing contact whose address stops being verified is flagged on the billing screen, and notices pause with the reason shown instead of bouncing silently.
  - 7. A test sets an outside billing contact and asserts they receive billing notices and cannot open any workspace content.
  - 8. A test asserts a non-owner admin cannot change the contact and sees why.
  - 9. A test removes the owner and asserts the billing contact is unchanged and the no-owner flag is set.
- **Data:** `workspace_billing_contacts(workspace_id, principal_id, kind, verified_at)` (`new`), migration number placeholder. The row holds who is billed, not how to reach them: a contact's address and phone are vault class, sealed in the private vault item exactly as the tax fields are (BCT-002), so a leaked table cannot be a list of people's mailboxes.
- **Access to a contact's details:** nobody reads another person's contact details from the app. The support path reaches them only through a time-boxed, revocable grant (`support_grants`, SUP-004), which records who acted, why, and when it was revoked, so a lookup is attributable rather than silent.
- **API and events:** `PUT /api/billing/contacts` (`new`). Events `billing.contact.changed`.
- **UI:** the billing screen's contact line and its change sheet.
- **Repo placement:** core `packages/core/src/billing/contacts.ts` (`new`), tests (`new`).
- **Dependencies:** ADX-004, ADX-005, BIL-001, NTF-001.
- **Acceptance:**
  - [ ] One contact and an optional second, both verified people.
  - [ ] An outside contact gets billing notices and no content access.
  - [ ] Membership never implies billing contact.
  - [ ] Only the owner changes it, and the change is audited.
  - [ ] An unverified contact pauses notices with a stated reason.
- **Test plan:** an outside-contact access test; a non-owner test; an owner-removal test; an unverified-address test.
- **Sources:** our design. No price or provider term is stated here.
- **Baseline:** `[ ]` no billing contact exists.
- **Arabic and RTL:** The contact line is translated; a name keeps its own script and direction.

### BCT-002 Tax details are recorded as given and validated, never invented

- **Parent / sub-features:** BCT-001. Children BCT-002.1 (fields), BCT-002.2 (validation).
- **What it does:** A workspace can record a tax identifier and a billing address that appear on its invoices, validated against the stated format for the country, and nothing is guessed or defaulted.
- **Rules and edge cases:**
  - 1. The fields are a country, a tax identifier, a legal name and a billing address; each is optional as a set, and the invoice states plainly when none was supplied.
  - 2. The identifier's format is checked against the stated rule for the chosen country, and a failing format is refused with the expected shape, not silently accepted.
  - 3. A change to any tax field applies to invoices issued after it and never rewrites an invoice already issued; a correction is a new document (BIL-001 rule 7).
  - 4. The billing address is a structured address, not a free-text block, so a country change cannot leave a mismatched postcode format.
  - 5. The legal name defaults to the workspace name but is editable, and the invoice shows the legal name when one is set.
  - 6. A country whose format we do not validate is accepted as given and marked unvalidated on the invoice, rather than being refused or pretended to be checked.
  - 11. The fields live in the private vault, sealed with the vault key, and never in a table: there is no `workspace_tax_details` and there is no server route that accepts them, so no query, export or backup of the database can produce a tax identifier.
  - 12. A vault that does not exist yet and a vault that is locked are two different states, and the screen says which one it is: "no vault on this device yet" offers to create one, "locked" offers to unlock. Neither is shown as a form that fails on save.
  - 13. What leaves the device is the invoice line, not the fields: the invoice carries the supplied legal name and the masked identifier, and the sealed body never travels.
  - 7. Tax fields are visible only to the owner and the billing contact, and are never shown to a plain member.
  - 8. A test enters a malformed identifier and asserts the refusal names the expected shape.
  - 9. A test changes the tax identifier and asserts an already-issued invoice is unchanged.
  - 10. A test asserts an unvalidated country is marked as such on the invoice.
- **Data:** no table. The fields are one private-vault item, classified `vault` (`TAX_DETAILS_CLASSIFICATION` in `packages/core/src/billing/tax.ts`), whose sealed body is `{ kind: 'billing-tax', v: 1, details }`. A `workspace_tax_details` table is explicitly **not** part of this design; if one is ever proposed, it is a change to the vault classification and needs the owner's word.
- **API and events:** no route and no event. The panel reads and writes the vault item through the private vault controller on the device; the server never sees the fields, so there is nothing to accept and nothing to announce. The invoice line is produced where the invoice is (BIL-001).
- **UI:** the tax panel on the billing screen (`apps/web/src/components/BillingTaxPanel.tsx`, shipped), and the invoice's tax block.
- **Repo placement:** core `packages/core/src/billing/tax.ts` (shipped: `validateTaxDetails`, `maskTaxId`, `toVaultPayload` / `fromVaultPayload`, `taxInvoiceLine`, `TAX_ID_RULES`); the panel (shipped); the panel's vault round-trip test (shipped); message keys in `packages/core/src/i18n/catalogs/lanes/l5v-billing-tax.ts` (shipped).
- **Dependencies:** BCT-001, BIL-001, ADX-002.
- **Acceptance:**
  - [x] Fields are optional as a set and their absence is stated on the invoice (`taxInvoiceLine`).
  - [x] A malformed identifier is refused with the expected shape (`validateTaxDetails` returns the issue, never a bare "invalid").
  - [ ] A change never rewrites an issued invoice.
  - [x] An unvalidated country is marked, not refused.
  - [ ] Only the owner and billing contact see tax fields.
  - [x] Nothing is written to a table: the sealed body carries no plaintext and a locked vault refuses the write (panel test).
- **Test plan:** a format-refusal test; an issued-invoice-unchanged test; an unvalidated-country test; a visibility test.
- **Sources:** our design. No tax rate or jurisdiction rule is stated here.
- **Baseline:** `[x]` shipped as a vault item with a panel on the billing screen. The validation module and the panel's round trip are on main; the invoice's tax block and the owner/billing-contact visibility rule are not yet.
- **Arabic and RTL:** Address fields follow the chosen country's order; the form mirrors and identifiers stay Latin.

### BCT-003 An invoice reaches the billing contact and the owner can always fetch it

- **Parent / sub-features:** BCT-001. Children BCT-003.1 (delivery), BCT-003.2 (fetch).
- **What it does:** Each invoice is sent to the billing contact, the owner can always download it from the app, and no invoice is mailed to a member who is not a billing contact.
- **Rules and edge cases:**
  - 1. Delivery goes to the billing contact and the optional second contact, and to nobody else by default.
  - 2. The owner can download any past invoice from the billing screen without asking support, and the download works while the workspace is over its limit or has a failed payment (BIL-004).
  - 3. A delivery failure is retried on a stated schedule and then flagged on the billing screen, so a bounced invoice is visible rather than assumed delivered.
  - 4. The invoice email states the amount, the period and the invoice number, and carries no workspace content and no payment instrument detail.
  - 5. A member who is not a billing contact receives no invoice email and cannot download invoices, even if they can see the billing screen's plan information.
  - 6. The billing screen shows the last delivery attempt and its result, so "did it arrive" has an answer in the app.
  - 7. Downloading an invoice is recorded with who downloaded it, which matters for a shared workspace where several people handle accounts.
  - 8. A test asserts a non-contact member receives no invoice email and cannot download.
  - 9. A test asserts the owner downloads while the workspace has a failed payment.
  - 10. A test forces a delivery failure and asserts the retry and the flag.
- **Data:** invoice delivery records (`new`); the invoice itself is BIL-001's.
- **API and events:** `GET /api/billing/invoices/:id/download` (`new`). Events `invoice.delivered`, `invoice.delivery_failed`.
- **UI:** the invoices list with delivery state and the download action.
- **Repo placement:** core `packages/core/src/billing/invoice-delivery.ts` (`new`), tests (`new`).
- **Dependencies:** BCT-001, BIL-001, BIL-004, NTF-001.
- **Acceptance:**
  - [ ] Delivery goes to the billing contacts only.
  - [ ] The owner can download during a failed payment.
  - [ ] A failed delivery is retried and then flagged.
  - [ ] The email carries no content and no payment instrument detail.
  - [ ] Downloads are recorded with who did them.
- **Test plan:** a non-contact test; a failed-payment download test; a delivery-failure test; a download-audit test.
- **Sources:** our design.
- **Baseline:** `[ ]` no invoice or delivery record exists.
- **Arabic and RTL:** The email and the list are translated and right-aligned; the invoice number stays Latin.
