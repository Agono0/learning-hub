# 15.92 The invoice list

Header: repo read at branch head `54342bd4` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the billing screen's invoice list as a working surface: finding one invoice among hundreds. Delivery states are 50's family; corrections are 20's family; the documents are INR-002's family.

Read in the tree before writing:

- 16, 20 and 50 each hang a column or a state on the invoice list; nobody owns the list itself: its order, its filters, its totals. This file owns the surface, not the columns others own.

### IVL-001 The invoice list is newest-first with status, period and amount, and it filters by status and searches by number and buyer reference

- **Parent / sub-features:** root of 15.92. Children IVL-002 (the totals and the year view), IVL-003 (access and export).
- **What it does:** The billing screen lists invoices newest-first with number, issue date, status, amount and delivery state; the owner filters by status and searches by number or buyer reference.
- **Rules and edge cases:**
  - 1. Default order is newest-first by issue date, stable by number as tiebreak, because a billing list whose order wobbles between visits erodes trust in every number on it.
  - 2. Filters are the status set the docs own (draft, open, paid, void, corrected, past due) and nothing else, because a filter for every conceivable column is a query builder wearing a sidebar.
  - 3. Search matches the invoice number and the buyer's own reference (53's family), per the reference family's retrieval purpose, because those are the two strings anyone ever holds when they come looking.
  - 4. The list paginates at a stated page size with the total count shown, because an accounting surface that hides its completeness invites exactly the wrong doubt.
  - 5. A test seeds invoices across statuses and asserts the order, the filters, the search and the count.
- **Data:** reads only.
- **API and events:** the billing read path with filter and search parameters.
- **UI:** the list, the filter row, the search box.
- **Repo placement:** the billing views (`new`), tests (`new`).
- **Dependencies:** INR-001, BIL-001, CPY-001.
- **Acceptance:**
  - [ ] Stable newest-first.
  - [ ] Status filters only.
  - [ ] Number and reference search, count shown.
- **Test plan:** a filter-and-search test.
- **Sources:** our design.
- **Baseline:** `[ ]` the invoice list's own behavior is unspecified; only others' columns on it.
- **Arabic and RTL:** The list mirrors; numbers keep western digits per BIL-003.

### IVL-002 The list shows the period's totals without pretending to be accounting: filtered totals, plainly labeled

- **Parent / sub-features:** IVL-001. Children IVL-002.1 (the totals), IVL-002.2 (the honesty label).
- **What it does:** Under the current filter, the list shows the sum of the shown invoices' amounts and the count, labeled as the filtered total.
- **Rules and edge cases:**
  - 1. The totals derive from the filtered set at read time, per the derive-never-store discipline, because a cached billing total that drifts from the list above it is a discrepancy with the owner's own numbers.
  - 2. The label states the filter ("12 paid invoices, total ..."), because a bare sum over a filtered list reads as the grand total to a hurried eye.
  - 3. Corrected invoices contribute per the correction family's rules (20's file): the correction replaces, never adds, because double-counting a corrected invoice is how a workspace's books stop matching its payouts.
  - 4. Amounts render per BIL-003's figure rules in the workspace currency, because the list is billing surface and follows billing's rules.
  - 5. A test filters and asserts the totals against the filtered rows including a corrected pair.
- **Data:** reads only.
- **API and events:** the billing read path.
- **UI:** the totals line.
- **Repo placement:** the billing views (`new`), tests (`new`).
- **Dependencies:** IVL-001, CRN-001, BIL-003.
- **Acceptance:**
  - [ ] Derived from the filter.
  - [ ] Labeled as filtered.
  - [ ] Corrections replace, never add.
- **Test plan:** a totals test.
- **Sources:** our design.
- **Baseline:** `[ ]` no totals exist on the list.
- **Arabic and RTL:** The totals line is translated.

### IVL-003 The list is owner-and-billing-contact only, and its CSV export is the same rows with the same completeness rule as every export

- **Parent / sub-features:** IVL-001. Children IVL-003.1 (access), IVL-003.2 (the CSV).
- **What it does:** The list shows to the owner and the billing contact; a CSV export of the current filter downloads through the ordinary link flow (IDO-001's family).
- **Rules and edge cases:**
  - 1. Access follows the billing family's rule: owner and billing contact, nobody else, because the invoice list is the workspace's money history and membership is not clearance.
  - 2. The CSV exports exactly the filtered rows with stable headers, complete or loudly failed, per the export family's rules (FRS-007's discipline and CEX-001's completeness), because an accounting extract missing rows is a discrepancy generator.
  - 3. The CSV carries the same columns as the list plus the document's issue facts (currency, tax figures), per the billing document rules, because the export is the list's data, not a new report.
  - 4. The export is recorded in the audit log with actor, filter and row count (PRM-040's rules), because money data leaving the building is an audited act.
  - 5. A test exports a filter and asserts the rows match the list and the audit line exists.
- **Data:** no new storage.
- **API and events:** `invoice_list_export` mutation. Event `billing.invoice_list_exported`.
- **UI:** the export action on the list.
- **Repo placement:** the billing views and the export flow beside IDO-001, tests (`new`).
- **Dependencies:** IVL-001, IDO-001, PRM-040, BCT-003.
- **Acceptance:**
  - [ ] Owner and billing contact only.
  - [ ] Same rows, stable headers, complete or loud.
  - [ ] Audited.
- **Test plan:** an export-and-audit test.
- **Sources:** our design.
- **Baseline:** `[ ]` no list export exists.
- **Arabic and RTL:** The export action is translated; the CSV is data.
