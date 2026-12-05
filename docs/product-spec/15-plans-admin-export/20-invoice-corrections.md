# 15.20 Invoice corrections and credit notes

Header: repo read at branch head `e35a99f6` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the correction document: what happens when an issued invoice is wrong, when money has to be credited, and how the app shows a corrected balance without editing history. Invoice content is `07-billing-hygiene-and-support.md` (BIL-001); currency and billing timezone are BIL-003; the billing contact who receives it is `16-billing-contact-and-tax-details.md` (BCT-003); tax details are BCT-002.

Read in the tree before writing:

- `07-billing-hygiene-and-support.md` BIL-001 rule 7 already states that an invoice is not edited in place and that a correction is a new document. This file states what that new document is, what links it to the original, and what the app shows afterwards.
- `packages/db/src/schema.ts` has no invoice, credit or payment table and no billing provider integration, so every row here is `[ ]` new with a migration placeholder.
- No price, rate or tax figure is stated anywhere in this file; the entries describe documents, links and states, not amounts.
- `08-retention-and-data-lifecycle.md` RET-001 keeps financial records for their own period; a correction is part of that record rather than a replacement for it.

### CRN-001 A correction is a new document that names the invoice it corrects

- **Parent / sub-features:** root of 15.20. Children CRN-002 (what the app shows), CRN-003 (delivery and record).
- **What it does:** When an issued invoice is wrong, a correction document is issued that names the original invoice, states what was wrong and what the corrected position is, and leaves the original untouched.
- **Rules and edge cases:**
  - 1. A correction carries its own number, its own issue date, a reference to the original invoice number and the reason category: wrong seat count, wrong period, wrong plan, duplicate charge, or a goodwill adjustment.
  - 2. The original invoice is never edited, renumbered or withdrawn from the record; the pair is what tells the story.
  - 3. A correction states the corrected position in words as well as in figures, so a reader does not have to compute the difference between two documents.
  - 4. A correction that reduces what was charged produces a credit; a correction that increases it produces a new charge, and both are stated as such rather than as a negative or positive number alone.
  - 5. Only one correction may be outstanding against an invoice at a time; a second correction must reference the first, so a chain is visible rather than two competing documents.
  - 6. A correction's tax treatment is recomputed for the corrected position and the document states which tax details it used (BCT-002), including when the corrected position crosses a tax boundary.
  - 7. A correction is never issued against a draft or an unpaid invoice that has not been issued; a draft is simply corrected before issue.
  - 8. A test issues a correction and asserts the original's fields are unchanged and the correction names it.
  - 9. A test issues a second correction and asserts it must reference the first.
  - 10. A test corrects a draft and asserts no correction document is produced.
- **Data:** `invoice_corrections(id, number, original_invoice_id, prior_correction_id, reason, corrected_position JSON, tax_details JSON, issued_at)` (`new`), migration number placeholder.
- **API and events:** `POST /api/billing/invoices/:id/corrections` (`new`). Events `invoice.corrected`.
- **UI:** the invoice list showing corrections beside their originals, and the correction form.
- **Repo placement:** core `packages/core/src/billing/corrections.ts` (`new`), tests (`new`).
- **Dependencies:** BIL-001, BIL-003, BCT-002.
- **Acceptance:**
  - [ ] A correction names the original and its reason category.
  - [ ] The original is never edited.
  - [ ] The corrected position is stated in words and figures.
  - [ ] A credit and a new charge are labelled as such.
  - [ ] A second correction must reference the first.
- **Test plan:** an original-unchanged test; a chain test; a draft test; a tax-recompute test.
- **Sources:** our design; the no-edit rule is BIL-001 rule 7.
- **Baseline:** `[ ]` no invoice or correction table exists.
- **Arabic and RTL:** The document is translated and right-aligned; numbers use the locale's format and the invoice numbers stay Latin.

### CRN-002 The app shows the corrected position, not a rewritten history

- **Parent / sub-features:** CRN-001. Children CRN-002.1 (the view), CRN-002.2 (what is not recalculated).
- **What it does:** The billing screen shows the original, the correction and the resulting position in one place, and no past invoice is presented as if it had always said the corrected thing.
- **Rules and edge cases:**
  - 1. The billing screen shows each invoice with its corrections nested under it and the resulting net position for the period.
  - 2. A corrected figure is labelled as corrected wherever it appears, so a screenshot from before the correction and one from after are distinguishable.
  - 3. Usage figures that fed the original are not rewritten; the screen shows the usage the original used and the usage the correction used, when they differ.
  - 4. The seat count on the entitlements screen is current, and the screen states which invoice a current count would be billed on, so a correction does not make the seat number look wrong.
  - 5. The download of an original invoice returns the original document, and the download of a correction returns the correction; neither returns a merged document.
  - 6. A test issues a correction and asserts the original download is byte-identical to the pre-correction download.
  - 7. A test asserts the nested view shows the net position for the period.
  - 8. A test asserts a corrected figure is labelled everywhere it appears.
- **Data:** the correction rows (CRN-001) and the invoice's own stored document.
- **API and events:** `GET /api/billing/invoices?includeCorrections=true` (`new`).
- **UI:** the nested list and the net position.
- **Repo placement:** core `packages/core/src/billing/corrections.ts` (`new`), the billing screen (`new`), tests (`new`).
- **Dependencies:** CRN-001, BIL-001, ENT-004.
- **Acceptance:**
  - [ ] Corrections are nested under their originals with a net position.
  - [ ] Corrected figures are labelled wherever shown.
  - [ ] Usage behind each document is shown when it differs.
  - [ ] Downloads return the document asked for, never a merge.
  - [ ] The current seat count is tied to a named invoice.
- **Test plan:** an original-download test; a nested-view test; a label test; a usage-diff test.
- **Sources:** our design.
- **Baseline:** `[ ]` no billing screen exists.
- **Arabic and RTL:** The list mirrors; document numbers stay Latin.

### CRN-003 A correction reaches the billing contact and stays in the record

- **Parent / sub-features:** CRN-001. Children CRN-003.1 (delivery), CRN-003.2 (record).
- **What it does:** A correction is delivered to the same people an invoice is delivered to, is downloadable afterwards, and is kept as long as the invoice it corrects.
- **Rules and edge cases:**
  - 1. Delivery follows the billing contact rules exactly (BCT-003), including the second contact and the owner's own download.
  - 2. The correction email names the original invoice number, the reason category and the net effect in words, and carries no workspace content.
  - 3. A delivery failure is retried and then flagged on the billing screen, the same way an invoice's failure is.
  - 4. The correction is retained for at least as long as the invoice it corrects, and deleting a workspace does not remove financial records before their period ends (RET-001).
  - 5. A member who is not a billing contact can see that a correction exists on the billing screen if they can see billing at all, but receives no email and cannot download it.
  - 6. The record links original, corrections and the resulting position, so a later reader can reconstruct the period without asking support.
  - 7. A test issues a correction and asserts delivery to both billing contacts and not to a plain member.
  - 8. A test forces a delivery failure and asserts the retry and flag.
  - 9. A test deletes the workspace and asserts financial records remain for their period.
- **Data:** the delivery records from BCT-003's path (`new`).
- **API and events:** the correction's delivery path (`new`). Events `invoice.correction.delivered`.
- **UI:** the delivery state on the correction row.
- **Repo placement:** core `packages/core/src/billing/corrections.ts` (`new`), tests (`new`).
- **Dependencies:** CRN-001, BCT-003, RET-001.
- **Acceptance:**
  - [ ] Delivery follows the billing contact rules.
  - [ ] The email names the original and the net effect in words.
  - [ ] A failed delivery is retried then flagged.
  - [ ] Retention keeps the correction as long as the invoice.
  - [ ] A plain member receives no email and cannot download.
- **Test plan:** a delivery-recipients test; a failure-retry test; a retention-after-delete test; a member-block test.
- **Sources:** our design.
- **Baseline:** `[ ]` no delivery path exists.
- **Arabic and RTL:** The email is translated and right-aligned; invoice numbers stay Latin.
