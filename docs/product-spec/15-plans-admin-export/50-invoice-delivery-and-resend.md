# 15.50 Invoice delivery and resend

Header: repo read at branch head `4802f0b1` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the invoice's journey after it is issued: where it is sent, whether it landed, and how the owner gets another copy. Invoice content is `07-billing-hygiene-and-support.md` (BIL-001); the billing contact is `16-billing-contact-and-tax-details.md` (BCT-003); corrections are `20-invoice-corrections.md`; invitation mail states are `37-invitation-mail-delivery-status.md` (MLG-001's family, whose delivery-state discipline this file follows).

Read in the tree before writing:

- BIL-001 owns issuing the invoice and BCT-003 owns who receives it; this file owns the send's state and the resend, and changes neither the document nor its recipient rules.
- MLG-001's closed state set (sending, sent, delivered, bounced, complained) applies to invoice mail identically; this file cites it rather than restating it.
- An invoice is also always downloadable from the billing screen; INR-003 states why that makes the resend a convenience, never a crisis.

### INR-001 Every issued invoice shows where its email went, in the same stated states as any workspace mail

- **Parent / sub-features:** root of 15.50. Children INR-002 (the resend), INR-003 (the download that always works).
- **What it does:** The billing screen's invoice list carries each invoice's email delivery state with its time, sent to the billing contact's address, under MLG-001's closed state set.
- **Rules and edge cases:**
  - 1. Each invoice row shows the mail's state and the address it went to, from the mail path's own events, never from the UI's hopes, per MLG-001 rule 2.
  - 2. A bounced invoice mail is a stated billing problem: the row says the invoice could not be delivered, with the bounce kind in plain words, because an invoice that never arrives becomes a missed payment with an innocent face.
  - 3. A complained invoice mail says so plainly and no resend is offered to that address until the contact changes, following MLG-002's no-resend-after-complaint rule.
  - 4. The state is per send: a resend starts a fresh state line, and the row shows the latest with the send count, per MLG-001 rule 4.
  - 5. Changing the billing contact (BCT-003's flow) offers to resend the current period's unpaid invoice to the new address, because that is the moment the old address mattered.
  - 6. A test issues an invoice and asserts the state line and address.
  - 7. A test bounces and complains, asserting each treatment.
  - 8. A test changes the contact and asserts the resend offer.
- **Data:** `invoices.mail_state, invoices.mail_state_at, invoices.send_count` (`new` columns), migration number placeholder.
- **API and events:** part of the billing routes. Events `invoice.mail_state.changed`.
- **UI:** the invoice list's state column.
- **Repo placement:** core `packages/core/src/billing/invoice-mail.ts` (`new`), tests (`new`).
- **Dependencies:** BIL-001, BCT-003, MLG-001, MLG-002.
- **Acceptance:**
  - [ ] MLG's closed state set on each invoice.
  - [ ] Bounces are named billing problems.
  - [ ] Complaints block resends to that address.
  - [ ] Resends reset the line with a count.
  - [ ] Contact changes offer the resend.
- **Test plan:** a state test; a bounce test; a complaint test; a contact-change test.
- **Sources:** our design; the state discipline follows MLG-001.
- **Baseline:** `[ ]` no invoice mail state exists.
- **Arabic and RTL:** The states are translated; addresses keep their direction.

### INR-002 Resending is one action, rate-limited, recorded, and never a new invoice

- **Parent / sub-features:** INR-001. Children INR-002.1 (the resend), INR-002.2 (the record).
- **What it does:** The owner can resend an invoice's email to the billing contact; the resend carries the identical document, and every send is on the invoice's history.
- **Rules and edge cases:**
  - 1. A resend sends the same issued document, byte for byte: a resend never edits, re-numbers or re-dates, because an invoice that changes between sends is two invoices wearing one number.
  - 2. Resending to a different address means changing the billing contact first (BCT-003's flow), stated on the resend action, because the address of record is the only address invoices go to.
  - 3. Resend is rate-limited per invoice with a stated bound, and the row shows when another is possible, per MLG-003's rule.
  - 4. Every send attempt writes the invoice's history with actor and time, and the audit view (PRM-040) shows the full mail story of the invoice.
  - 5. A corrected invoice (20's file) is its own document with its own send; a resend of the original never stands in for the correction, and the invoice list keeps them apart.
  - 6. A test resends and asserts byte-identical content, the rate limit and the history entries.
  - 7. A test attempts a resend to another address and asserts the contact-change path.
  - 8. A test corrects an invoice and asserts the documents stay apart.
- **Data:** the mail-state columns and the invoice history (INR-001).
- **API and events:** `POST /api/invoices/:id/resend` (`new`). Events `invoice.resent`.
- **UI:** the resend action with its next-allowed note.
- **Repo placement:** core `packages/core/src/billing/invoice-mail.ts` (`new`), tests (`new`).
- **Dependencies:** INR-001, BCT-003, MLG-003, PRM-040.
- **Acceptance:**
  - [ ] Resends are byte-identical.
  - [ ] Other addresses go through the contact change.
  - [ ] Rate-limited with the next-allowed time shown.
  - [ ] Every attempt is on the record.
  - [ ] Corrections are their own documents.
- **Test plan:** an identity test; a rate test; a correction-separation test.
- **Sources:** our design.
- **Baseline:** `[ ]` no resend exists.
- **Arabic and RTL:** The actions are translated.

### INR-003 The invoice is always downloadable, so mail is a courtesy, not the only copy

- **Parent / sub-features:** INR-001. Children INR-003.1 (the download), INR-003.2 (what the download carries).
- **What it does:** Every invoice is downloadable from the billing screen by the billing contact and owners, in the issued format, regardless of mail state, so a lost email never blocks an accountant.
- **Rules and edge cases:**
  - 1. The download is the issued document as issued, available from the invoice list, because the mail is a delivery courtesy and the document is the record.
  - 2. Access follows the billing roles (BIL-001's family): owners and the billing contact, and the download writes no audit row, because reading one's own invoice is not a watchable act (contrast USG-003's per-member data, which is).
  - 3. The download carries the invoice's own number, dates, currency and tax lines as issued (BIL-001, BCT-002), and a corrected invoice downloads as the correction document, never silently swapped into the original's place.
  - 4. The billing screen says once that mail delivery is a courtesy and the download is the record, because the owner who knows this never panics at a bounce.
  - 5. A workspace suspension (SUS's family) does not remove invoice downloads for the owner, because a workspace that owes or is owed still needs its documents.
  - 6. A test downloads in each mail state and asserts the identical issued document.
  - 7. A test downloads a corrected pair and asserts the two documents stay distinct.
  - 8. A test downloads during suspension and asserts access holds.
- **Data:** no new tables; the issued documents (BIL-001's tables).
- **API and events:** `GET /api/invoices/:id/download` (`new`). No new events.
- **UI:** the download action and the courtesy note.
- **Repo placement:** core `packages/core/src/billing/invoice-mail.ts` (`new`), tests (`new`).
- **Dependencies:** INR-001, BIL-001, BCT-002.
- **Acceptance:**
  - [ ] The download is always the issued document.
  - [ ] Billing-role access, no audit row.
  - [ ] Corrections download as their own documents.
  - [ ] The courtesy note is on the screen.
  - [ ] Suspension never removes invoice access.
- **Test plan:** a per-state download test; a correction test; a suspension test.
- **Sources:** our design.
- **Baseline:** `[ ]` no download path exists.
- **Arabic and RTL:** The note is translated; the document itself renders per BIL-003's formats.
