# 15.74 Invoice numbering

Header: repo read at branch head `4e72dc11` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the invoice number: its shape, its sequence and its gaps. Invoice content is BIL-001's family; delivery and resend are 50's file (INR-001's family); corrections are 20's file.

Read in the tree before writing:

- BIL-001's data names `invoices(id, ...)` but no numbering rule; BIL-003 rule 8 already requires the number to stay Latin digits on an Arabic invoice, so the number's shape is a stated thing - this file states it.

### NUM-001 Every issued invoice carries a unique, sequential, gap-explained number from one stated scheme

- **Parent / sub-features:** root of 15.74. Children NUM-002 (the scheme's parts), NUM-003 (gaps, tests and failures).
- **What it does:** Issuance assigns the next number in the workspace's sequence; the number is unique per workspace, monotone, and shown on the document, the screens and the exports.
- **Rules and edge cases:**
  - 1. Numbers are assigned at issue time, never at draft time, because a number burned on a draft that never issues is a gap the auditor will ask about, and issuance is the moment the document becomes real.
  - 2. The sequence is per workspace, monotone increasing with no reuse, ever, even after deletion, because a reused invoice number is how two different documents end up answering to one name.
  - 3. The assignment runs inside the issuing transaction with a uniqueness constraint behind it, because a number assigned outside the transaction is a number that can be lost or doubled under retry.
  - 4. The number is stable text once assigned: it never reformats, never re-pads, per INR-002's byte-identical document rule, because the number is part of the document's identity.
  - 5. A correction document (CRN-001's family) gets its own number in the same sequence, with the corrected invoice named on it, because a correction is a document and documents get numbers.
  - 6. A test issues two invoices and asserts unique, increasing numbers.
  - 7. A test issues, fails mid-transaction and asserts no number was burned.
  - 8. A test deletes (where lawful) and asserts the number is never reused.
- **Data:** `invoices.number` (`new` column, unique per workspace), a per-workspace counter row (`new`, migration placeholders).
- **API and events:** the issue path. Event `invoice.issued` carries the number.
- **UI:** the number on the invoice screen, the list and the document.
- **Repo placement:** invoice issuance beside BIL-001's family (`new`), tests (`new`).
- **Dependencies:** BIL-001, INR-002, CRN-001.
- **Acceptance:**
  - [ ] Assigned at issuance, in-transaction.
  - [ ] Unique, monotone, never reused.
  - [ ] Corrections numbered in the same sequence.
- **Test plan:** a sequence test; a rollback test; a no-reuse test.
- **Sources:** our design.
- **Baseline:** `[ ]` no numbering rule exists.
- **Arabic and RTL:** The number stays Latin digits everywhere, per BIL-003 rule 8, so it matches the provider's record.

### NUM-002 The scheme's parts are stated and boring: a prefix, a year, a sequence, and nothing clever

- **Parent / sub-features:** NUM-001. Children NUM-002.1 (the format), NUM-002.2 (year rollover).
- **What it does:** The number reads `INV-2026-000123` - a fixed prefix, the issue year, a zero-padded sequence - and the format is documented on the billing screen.
- **Rules and edge cases:**
  - 1. The parts are prefix, year, sequence, all Latin, no per-customer or per-plan cleverness, because a clever number is information leak and parsing pain dressed as order.
  - 2. The year is the issue year in the workspace's billing timezone (BIL-003's family), because an invoice issued at 00:30 on January 1 must not carry last year's number because the server lives elsewhere.
  - 3. The sequence continues across year rollover; only the year part changes, because restarting the count annually makes "invoice 000041" ambiguous across years and the whole point is one name per document (`proposal`: continuous sequence chosen over annual reset for uniqueness simplicity).
  - 4. The padding width is stated and grows without renumbering when exceeded, because re-padding old numbers breaks every saved copy in every accounting folder.
  - 5. A test issues across a year boundary and asserts the year part and the continuing sequence.
  - 6. A test asserts the format documentation matches the issued numbers.
- **Data:** the number string (NUM-001).
- **API and events:** covered by NUM-001's event.
- **UI:** the documented format line on the billing screen.
- **Repo placement:** issuance beside BIL-001's family (`new`), tests (`new`).
- **Dependencies:** NUM-001, BIL-003.
- **Acceptance:**
  - [ ] Three boring parts, Latin only.
  - [ ] Billing-timezone year boundary.
  - [ ] No renumbering, ever.
- **Test plan:** a rollover test; a documentation test.
- **Sources:** our design.
- **Baseline:** `[ ]` no scheme exists.
- **Arabic and RTL:** The format line is translated; the number format itself never localizes.

### NUM-003 A gap in the sequence is a recorded event with a reason, never a silent hole

- **Parent / sub-features:** NUM-001. Children NUM-003.1 (the gap record), NUM-003.2 (the export's honesty).
- **What it does:** If a number is ever consumed without an invoice surviving (a rolled-back issue, a lawful erasure), the gap is listed with its reason on a stated screen and noted in the ledger export.
- **Rules and edge cases:**
  - 1. The gap record says the number, the date and the reason class (rollback, erasure), written when the gap occurs, because reconstructing gaps after the fact is archaeology and recording them is one row.
  - 2. A lawful erasure under the member-data lane (17's file) leaves the number and the reason, never the content, because the number's existence is the books' fact and the content is the person's.
  - 3. The ledger export (CEX-001's family) lists gaps in its stated place, because an export with a silent hole invites the accountant to assume a missing document and start a search that cannot succeed.
  - 4. The gap screen is owner-visible, not hidden in operations, because the owner is the one whose auditor asks.
  - 5. A test forces a rollback gap and asserts the record and its reason.
  - 6. A test asserts the export's gap listing.
- **Data:** `invoice_number_gaps(workspace_id, number, reason, created_at)` (`new` table, migration placeholder).
- **API and events:** the issue path's failure branch. Event `invoice.number_gapped`.
- **UI:** the gaps list on the billing screen.
- **Repo placement:** issuance beside BIL-001's family (`new`), tests (`new`).
- **Dependencies:** NUM-001, CEX-001.
- **Acceptance:**
  - [ ] Gaps recorded with reason at occurrence.
  - [ ] Erasure leaves number and reason only.
  - [ ] Export lists gaps.
- **Test plan:** a gap test; an export test.
- **Sources:** our design.
- **Baseline:** `[ ]` no gap handling exists.
- **Arabic and RTL:** The gap reasons are translated.
