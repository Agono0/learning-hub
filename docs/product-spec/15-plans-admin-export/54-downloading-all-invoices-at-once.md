# 15.54 Downloading all invoices at once

Header: repo read at branch head `aed0a1e3` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the bulk path for invoice documents: one archive, for the accountant who closes a year at a time. The single-invoice download is `50-invoice-delivery-and-resend.md` (INR-003's family); invoice content is BIL-001's family; large exports running as jobs with expiring links are XAR-003's family in `05-export-and-archive.md`.

Read in the tree before writing:

- INR-003's rules apply in full: billing-role access, the issued document as issued, and corrections as their own documents; the bulk path changes the packaging, never the documents.
- XAR-003's job discipline applies: a bulk download runs as a job with a link that expires, because a year of invoices does not fit in a request.
- RET-004's family owns archive deletion; the invoice archive is one of those archives and is deleted on its schedule, provably.

### BIX-001 The owner can request one archive of a chosen period's invoices, built as a job

- **Parent / sub-features:** root of 15.54. Children BIX-002 (the archive's shape), BIX-003 (the honesty rules).
- **What it does:** The owner or billing contact picks a period (a year, a quarter, or the whole history); the archive builds as a job and the billing contact gets a link that expires, containing every invoice issued in the period.
- **Rules and edge cases:**
  - 1. Access follows INR-003's billing roles exactly: owners and the billing contact, with the request recorded, because a bulk copy of every invoice is the whole billing history leaving the building.
  - 2. The period is chosen from stated presets or explicit dates, and the archive's manifest names the period as chosen, because "all invoices.zip" that quietly means "since March" is how audits go wrong.
  - 3. The archive contains every invoice issued in the period, including voided and corrected ones with their states marked, because an accountant's year is complete or it is wrong (20's file owns those states).
  - 4. The build runs as a job per XAR-003's family, with the link's expiry stated when the link arrives and the archive's deletion logged per RET-004, because an eternal link to the billing history is a breach on a timer.
  - 5. The job is idempotent and its result is byte-stable for a closed period: asking twice for the same closed year gives the same archive, because an accountant who downloads twice and gets two different years stops trusting both.
  - 6. A test requests a period and asserts the manifest, the states and the access record.
  - 7. A test requests the same closed period twice and asserts byte-stability.
  - 8. A test lets the link expire and asserts the deletion is logged.
- **Data:** no new tables; the job and archive registries are XAR-003's and RET-004's.
- **API and events:** `POST /api/billing/invoices/archive` (`new`) returning a job. Events `billing.invoices_archive.ready`.
- **UI:** a bulk-download action on the billing screen with the period picker.
- **Repo placement:** core `packages/core/src/billing/invoice-archive.ts` (`new`), tests (`new`).
- **Dependencies:** INR-003, XAR-003, RET-004, BIL-001.
- **Acceptance:**
  - [ ] Billing roles, recorded requests.
  - [ ] The manifest names the period as chosen.
  - [ ] Voided and corrected invoices are included, marked.
  - [ ] Closed periods are byte-stable.
- **Test plan:** a manifest test; a stability test; an expiry test.
- **Sources:** our design.
- **Baseline:** `[ ]` no bulk invoice download exists; INR-003 is per-invoice.
- **Arabic and RTL:** The manifest and the mail are translated.

### BIX-002 Inside the archive: one document per invoice, named by number and date, plus a manifest

- **Parent / sub-features:** BIX-001. Children BIX-002.1 (the naming), BIX-002.2 (the manifest).
- **What it does:** Each invoice is its own document in the archive, named with its number, its issue date and its buyer reference when one exists (PON-001's family); a manifest lists them all with the fields an auditor sorts by.
- **Rules and edge cases:**
  - 1. File names carry the invoice number and the issue date in a stated order, with the buyer reference appended when set, per XAR-004's rule that filenames keep the user's words, because an archive of `invoice (47).pdf` is an archive of nothing.
  - 2. The manifest is a plain table inside the archive: number, date, amount, currency, state, reference, one row per invoice, in the archive's own format (XAR-002's readable-files rule), because the manifest is what turns a folder of documents into books.
  - 3. Correction documents sit beside the invoice they correct, named so the pair sorts together, per 20's file rule that a correction is its own document, never a replacement.
  - 4. Documents render exactly as INR-003's download renders them: the issued document as issued, with no "archive copy" watermark or re-dating, because the archive's whole value is that it is the same paper.
  - 5. A test opens the archive and asserts the naming, the sorting of correction pairs and the manifest's fields.
  - 6. A test compares an archived document to the INR-003 download and asserts they match.
- **Data:** none.
- **API and events:** the archive job. No new events.
- **UI:** none beyond BIX-001.
- **Repo placement:** core `packages/core/src/billing/invoice-archive.ts` (`new`), tests (`new`).
- **Dependencies:** BIX-001, XAR-002, XAR-004, PON-001, INR-003.
- **Acceptance:**
  - [ ] Names carry number, date and reference.
  - [ ] The manifest is a plain, complete table.
  - [ ] Corrections sort with their originals.
  - [ ] Documents match the single-invoice download.
- **Test plan:** a naming test; a manifest test; a match test.
- **Sources:** our design.
- **Baseline:** `[ ]` no archive shape exists.
- **Arabic and RTL:** Filenames keep their scripts per XAR-004.

### BIX-003 The archive never includes what was never an invoice, and its absence is stated, not silent

- **Parent / sub-features:** BIX-001. Children BIX-003.1 (the boundary), BIX-003.2 (the empty period).
- **What it does:** The archive holds issued invoices only; draft charges, receipts for one-off payments that were never invoiced, and credit notes that are not invoices stay out, and the manifest states what the period contained and what it did not.
- **Rules and edge cases:**
  - 1. Only documents issued under BIL-001's family enter the archive; anything else the billing system holds is excluded by kind, and the manifest states the exclusions, because an archive that sweeps in drafts turns working papers into records.
  - 2. A period with no invoices produces an archive with an empty manifest that says so, never a failed job, because "nothing was billed that year" is a true and useful answer.
  - 3. The archive is never a substitute for the workspace's retention duties: the screen states that deleting the workspace (08's file) deletes the billing history with it, and the archive is the owner's copy to keep, because a billing history that exists only inside a deletable app is not a record, it is a cache.
  - 4. The archive request, its period and its download are on the audit view (AUD-001), because the whole history leaving is exactly the event an auditor asks about first.
  - 5. A test requests an empty period and asserts the honest empty manifest.
  - 6. A test asserts the audit entries for request and download.
- **Data:** none.
- **API and events:** the archive job and the audit view. No new events.
- **UI:** the exclusion note and the retention note on the archive screen.
- **Repo placement:** core `packages/core/src/billing/invoice-archive.ts` (`new`), tests (`new`).
- **Dependencies:** BIX-001, BIL-001, AUD-001.
- **Acceptance:**
  - [ ] Issued invoices only, exclusions stated.
  - [ ] Empty periods produce honest archives.
  - [ ] The retention note is on the screen.
  - [ ] Requests and downloads are audited.
- **Test plan:** an empty-period test; an audit test.
- **Sources:** our design.
- **Baseline:** `[ ]` no boundary notes exist.
- **Arabic and RTL:** The notes are translated.
