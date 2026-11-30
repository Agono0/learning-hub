# 15.96 Keeping billing records for the legal period

Header: repo read at branch head `68ab76f2` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the rule that invoices and charges outlive everything else: retention jobs, workspace deletion and export cleanup stop at the legal retention period for billing records. The retention engine is `08-retention-and-data-lifecycle.md` (RET-001), which deliberately does not list invoices among its kinds; this file is why.

Read in the tree before writing:

- `packages/db/migrations/` for the migration placeholder
- `08-retention-and-data-lifecycle.md` for the retention kinds list this extends by exclusion

### BRR-001 Invoices, credit notes and charges are kept for the legal period and cannot be deleted earlier by anyone

- **Parent / sub-features:** RET-001. Children BRR-001.1 (the period), BRR-001.2 (enforcement).
- **What it does:** Every issued invoice, credit note and charge row carries a keep-until date set from the seller's stated retention obligation, and no product action deletes the record before that date.
- **Rules and edge cases:**
  - 1. The keep-until date is set at issue from a stated period per seller jurisdiction, kept in one config table with its source note, because a number scattered through code is a number that drifts from the law. `[unverified]` the exact periods; they are set per jurisdiction at configuration, never hard-coded per record.
  - 2. The retention engine (RET-001) never selects a billing record, whatever the workspace's retention settings say; the kinds list excludes them by design and this file states that exclusion.
  - 3. Workspace deletion (ADX-006) deletes content on schedule but billing records stay until their keep-until, stripped of content references, because the tax authority's claim outlives the workspace.
  - 4. A member data request (DGL-001) can erase personal data in content but the billing record keeps the legal minimum: the invoice number, amounts, tax and the buyer's billing details as issued, and the request report says so plainly.
  - 5. After the keep-until date, deletion follows the normal retention pass with a tombstone, like any other kind.
  - 6. A voided invoice (78's family) is still kept; voiding marks it, it does not erase it, because the gap in the number sequence is itself a record (NUM-001's family).
  - 7. The keep-until is stored on the row at issue, not computed on read, so a later change in the period never retroactively shortens a record's life.
  - 8. Support cannot shorten the period; a mistake in the config is fixed forward and the change is audited (PRM-040).
  - 9. Export archives (XAR-001) are not billing records: their retention stays the workspace's own setting, and this file says so to keep the boundary clean.
  - 10. A test asserts that a workspace deletion and a retention run both leave an under-period invoice untouched.
- **Data:** `invoices` and the charges ledger gain `keep_until date` (`new`, migration placeholder 081); the periods table `billing_retention_periods(jurisdiction, years, source_note)` (`new`, same migration).
- **API and events:** none new; the retention engine reads the column.
- **UI:** the billing screen shows "kept until <date>" on an invoice when the workspace is being deleted, so the owner understands what stays.
- **Repo placement:** the column and config in `packages/db/`; the exclusion filter in the retention job (`new` guard clause).
- **Dependencies:** RET-001; ADX-006 for workspace deletion; DGL-001 for data requests; the voiding family of 78; PRM-040 for the audit.
- **Acceptance:**
  - [ ] No path deletes a billing record before its keep-until.
  - [ ] The period is config with a source note, stored per row at issue.
  - [ ] Data requests keep the legal minimum and say so.
- **Test plan:** a deletion-blocking test; a workspace-delete preservation test; a post-period tombstone test.
- **Sources:** our design; tax record-keeping obligations are the driver and their exact lengths are `[unverified]` pending per-jurisdiction review.
- **Baseline:** [ ] verify the charges ledger table's real name (60's family) before adding the column.
- **Arabic and RTL:** the kept-until line renders the date in the workspace locale.

### BRR-002 The seller's retention periods are reviewed and the review is recorded

- **Parent / sub-features:** BRR-001.
- **What it does:** The periods config carries a last-reviewed date per jurisdiction, and a stale review shows in the compliance checklist (32's family), so the numbers do not quietly age out of date.
- **Rules and edge cases:**
  - 1. Each jurisdiction row has a reviewed-at date; a row older than a stated interval flags the workspace-compliance checklist item, not the workspace, because this is our obligation, not the customer's.
  - 2. Changing a period writes the old and new value to the audit trail with the operator and the source note.
  - 3. A period increase applies to new issues only; existing rows keep their stored keep-until, per BRR-001 rule 7.
  - 4. A new jurisdiction starts blocked from paid plans until its row exists, because selling first and researching later is how a launch becomes a correction.
- **Data:** `reviewed_at` on the periods table (within migration placeholder 081).
- **API and events:** none.
- **UI:** the review state lives on our own admin surface; customers never see it.
- **Repo placement:** the admin config screen (`new`).
- **Dependencies:** BRR-001; the checklist of 32; PRM-040.
- **Acceptance:**
  - [ ] A stale review flags our checklist with the jurisdiction named.
  - [ ] Period changes are audited and forward-only.
- **Test plan:** a staleness-flag test; an audit-content test.
- **Sources:** our design.
- **Baseline:** [ ] verify the internal admin surface this screen belongs to exists or record it as new.
- **Arabic and RTL:** internal-only surface; still localized per the platform's admin conventions.
