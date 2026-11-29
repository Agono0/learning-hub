# 15.53 A buyer's own reference on invoices

Header: repo read at branch head `aed0a1e3` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the short reference text a workspace's buyer needs printed on every invoice so their own bookkeeping can match it: a purchase-order number, a cost-center code, a project tag. Invoice content is `07-billing-hygiene-and-support.md` (BIL-001's family); the billing contact is `16-billing-contact-and-tax-details.md` (BCT-003's family); corrections are `20-invoice-corrections.md`.

Read in the tree before writing:

- BIL-001 owns what an invoice states; this file adds one owner-supplied field to that content, under the same rules: the app and the invoice show the same value.
- BCT-002's tax details are the model: buyer-supplied billing facts are entered once, shown before they are used, and audited when they change.
- A reference is not a legal field: unlike tax details, it changes nothing about the charge, and this file keeps that boundary plain.

### PON-001 The billing contact can set a reference text that prints on every future invoice

- **Parent / sub-features:** root of 15.53. Children PON-002 (changing it and what happens to old invoices), PON-003 (the honesty rules).
- **What it does:** The billing contact can save a short reference (their own purchase-order number or code) on the billing profile; every invoice issued after carries it in a stated place.
- **Rules and edge cases:**
  - 1. The reference is one short free-text field with a stated length bound, entered by the billing contact or an owner, because bookkeeping references are the buyer's private vocabulary and a structured picker would only pretend to know it.
  - 2. The reference prints in a stated, stable position on the invoice (BIL-001's document), and the setting screen shows a preview of that position, because a field whose landing spot is a surprise gets typed twice.
  - 3. The reference is validated only for length and characters, never for content, because it is the buyer's code, not ours, and a rejected hyphen is a support ticket, not a safeguard.
  - 4. Setting and changing the reference writes the audit view (PRM-040) with actor and time, following BCT-002's discipline for billing facts.
  - 5. The reference rides the invoice mail (INR-001's family) and the download (INR-003's family) identically, because a reference that exists only on one copy of the document exists nowhere.
  - 6. A test sets a reference and asserts it prints on the next issued invoice in the stated position.
  - 7. A test asserts the mail and the download carry the same reference.
  - 8. A test changes the reference and asserts the audit entry.
- **Data:** `billing_profile.buyer_reference` (`new` column, nullable), migration number placeholder.
- **API and events:** part of the billing-profile write path (BCT-003's family). Events `billing.buyer_reference.changed`.
- **UI:** the billing profile's reference field with its invoice preview.
- **Repo placement:** core `packages/core/src/billing/buyer-reference.ts` (`new`), tests (`new`).
- **Dependencies:** BIL-001, BCT-002, BCT-003, PRM-040.
- **Acceptance:**
  - [ ] One short free-text field.
  - [ ] A stated print position with a preview.
  - [ ] Length and character validation only.
  - [ ] Audited; identical on mail and download.
- **Test plan:** a print test; a mail-and-download test; an audit test.
- **Sources:** our design.
- **Baseline:** `[ ]` no buyer reference exists.
- **Arabic and RTL:** The field accepts any script; its label is translated.

### PON-002 Changing the reference touches future invoices only, and the screen says so

- **Parent / sub-features:** PON-001. Children PON-002.1 (the future-only rule), PON-002.2 (the correction path for the past).
- **What it does:** A changed reference applies to invoices issued after the change; already-issued invoices keep what they printed, and the change screen states this before saving.
- **Rules and edge cases:**
  - 1. Issued invoices never change, per the same document discipline as INR-002's byte-identical resends: a reference edit is not a reason to re-issue, and the change screen says so in one line before the save.
  - 2. A buyer who needs a past invoice to carry a different reference uses the correction flow (20's file), which issues a correction document, never a quiet edit, because an invoice that changes after issue is two documents sharing one number.
  - 3. Clearing the reference is a change like any other: future invoices print without it, and the audit entry records the removal, because an empty reference with no history looks like a bug to the next accountant.
  - 4. A renewal issued between the contact's edit and its save carries whichever value was set at issue time, and the invoice list shows the reference each invoice carried, because the boundary moment is the issue, not the click.
  - 5. A test changes the reference mid-period and asserts old and new invoices each keep their own value.
  - 6. A test clears the reference and asserts the audit entry and the reference-free next invoice.
  - 7. A test follows the correction path and asserts a correction document, not an edit.
- **Data:** the reference is copied onto each invoice row at issue (`new` column on the invoice record), migration number placeholder.
- **API and events:** the issue path stamps the reference. Events covered by PON-001's change event.
- **UI:** the change screen's future-only note and the invoice list's per-invoice reference.
- **Repo placement:** core `packages/core/src/billing/buyer-reference.ts` (`new`), tests (`new`).
- **Dependencies:** PON-001, INR-002.
- **Acceptance:**
  - [ ] Future invoices only, stated before saving.
  - [ ] The past goes through corrections.
  - [ ] Clearing is audited.
  - [ ] Each invoice shows what it carried.
- **Test plan:** a mid-period test; a clear test; a correction test.
- **Sources:** our design.
- **Baseline:** `[ ]` no change behavior exists.
- **Arabic and RTL:** The notes are translated.

### PON-003 The reference is never a tax or legal field, and the screen keeps that plain

- **Parent / sub-features:** PON-001. Children PON-003.1 (the boundary), PON-003.2 (the search).
- **What it does:** The reference field states that it does not change the invoice's legal or tax content; owners can search their invoice list by reference, because matching is the field's whole purpose.
- **Rules and edge cases:**
  - 1. The field's help text states it is the buyer's own bookkeeping label and changes nothing about tax, currency or the seller's details (BCT-002 owns the fields that do), because a buyer who puts a VAT number here and thinks the work is done has been misled by us.
  - 2. The invoice list can be searched and filtered by reference, per the same bounded-list discipline as every admin list, because the accountant's actual workflow is "find the one with our code."
  - 3. The member-list export and other exports (MEX-001's family) never carry the reference, because it belongs to billing documents, and billing facts travel in billing exports only.
  - 4. A workspace with no reference set sees no empty column and no prompt to fill one, because a field a buyer does not use is not a gap to nag about.
  - 5. A test searches by reference and asserts the bounded, correct result.
  - 6. A test asserts other exports lack the field.
- **Data:** none beyond PON-001 and PON-002.
- **API and events:** the invoice-list read path gains a reference filter (`new` parameter).
- **UI:** the help text and the search box.
- **Repo placement:** core `packages/core/src/billing/buyer-reference.ts` (`new`), tests (`new`).
- **Dependencies:** PON-001, BCT-002, MEX-001.
- **Acceptance:**
  - [ ] The not-a-tax-field note is on the screen.
  - [ ] Search by reference works and is bounded.
  - [ ] No leakage into other exports.
  - [ ] No nagging when unused.
- **Test plan:** a search test; an export test.
- **Sources:** our design.
- **Baseline:** `[ ]` no search or boundary notes exist.
- **Arabic and RTL:** The help text is translated.
