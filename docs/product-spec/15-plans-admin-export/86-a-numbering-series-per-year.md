# 15.86 A numbering series per year

Header: repo read at branch head `ddb9e9af` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns restarting invoice numbering each year, a plain requirement in several countries' invoicing rules. The numbering scheme is BIL-001's family; the legal-lane sibling is LGL-001's family.

Read in the tree before writing:

- BIL-001 owns the scheme (prefix, counter). Several jurisdictions expect a yearly series; this file adds the yearly reset as a scheme option, with the same atomicity rules.

### NSR-001 The owner can choose a yearly series: the counter restarts at a stated boundary and the year joins the number

- **Parent / sub-features:** root of 15.86, beside BIL-001. Children NSR-002 (the first invoice of the year), NSR-003 (the audit and the boundary cases).
- **What it does:** The numbering scheme gains a yearly-series option; invoice numbers carry the year and the counter restarts at one on the first invoice of each year.
- **Rules and edge cases:**
  - 1. The year is the invoice's issue-date year in the workspace's timezone, stated, because "which year" across timezones on New Year's Eve is a real question with a wrong answer per timezone.
  - 2. The format states where the year sits (the scheme's existing pattern with a year token), and the year is four digits, because two-digit years are a mistake the year 2000 already charged the industry for.
  - 3. Switching between continuous and yearly series applies to future invoices only and is audited, per the numbering-integrity rule, because renumbering history is the one thing the numbering scheme exists to prevent.
  - 4. The reset is automatic at the first invoice of the new year, never a manual act, because a reset the owner must remember is a reset that does not happen.
  - 5. A test issues invoices across the year boundary and asserts the year token and the restart.
- **Data:** the scheme gains `yearly` and the per-year counter rows (`new` columns and rows, migration placeholder 065).
- **API and events:** the settings write path; the numbering path.
- **UI:** the series choice on the numbering settings.
- **Repo placement:** core billing numbering beside BIL-001's family (`new`), tests (`new`).
- **Dependencies:** BIL-001, BCT-001.
- **Acceptance:**
  - [ ] Issue-date year, timezone stated.
  - [ ] Future-only switch, audited.
  - [ ] Automatic reset.
- **Test plan:** a year-boundary test.
- **Sources:** our design.
- **Baseline:** `[ ]` no yearly series option exists; the counter is continuous.
- **Arabic and RTL:** The settings copy is translated; the number keeps western digits per BIL-003's rule.

### NSR-002 The first invoice of a year is issued like any other, and the boundary race produces no duplicate numbers

- **Parent / sub-features:** NSR-001. Children NSR-002.1 (the atomic restart), NSR-002.2 (December-January race).
- **What it does:** The per-year counter increments atomically; two invoices issued simultaneously across the year boundary get their own year's numbers without collision.
- **Rules and edge cases:**
  - 1. The counter is per (workspace, year) and its increment is one atomic data-layer step, per the numbering family's atomicity rule, because a reset plus a race is the duplicate-number factory the scheme exists to prevent.
  - 2. An invoice dated in the old year issued after midnight still takes the old year's series, because the series follows the issue date, not the wall clock at the office.
  - 3. A test issues two invoices at the boundary concurrently and asserts distinct numbers in their correct series.
  - 4. A test backdates an invoice to the old year and asserts the old series continues.
- **Data:** the per-year counter rows.
- **API and events:** the numbering path.
- **UI:** none beyond the issued numbers.
- **Repo placement:** core billing numbering (`new`), tests (`new`).
- **Dependencies:** NSR-001, BIL-001.
- **Acceptance:**
  - [ ] Atomic per-year counter.
  - [ ] Issue-date governs the series.
  - [ ] No boundary duplicates.
- **Test plan:** a boundary-concurrency test; a backdate test.
- **Sources:** our design.
- **Baseline:** `[ ]` no per-year counter exists.
- **Arabic and RTL:** No new copy.

### NSR-003 The audit log records series changes, and exports and reminders keep full numbers with their years

- **Parent / sub-features:** NSR-001. Children NSR-003.1 (the audit line), NSR-003.2 (downstream displays).
- **What it does:** Every scheme change and every year's first issue writes an audit row; the document, the list, the reminders and the exports show the full number including the year.
- **Rules and edge cases:**
  - 1. The scheme change audit row records old and new scheme and who changed it (PRM-040's rules), because numbering is a compliance surface and its history is the point of the audit log.
  - 2. Downstream displays never truncate the year, including in the buyer's mail and the exported CSV, because "0042" without its series is ambiguous the moment two years meet in one spreadsheet.
  - 3. The numbering preview on the settings screen shows the next number in the current series with the year, per the preview discipline, because the owner choosing a series deserves to see the shape it makes.
  - 4. A test switches series, issues, and asserts the audit rows and the full-number displays.
- **Data:** audit rows.
- **API and events:** the settings and numbering paths. Event `billing.numbering_scheme_changed`.
- **UI:** the preview, the document, the list, the export.
- **Repo placement:** the numbering settings and downstream surfaces, tests (`new`).
- **Dependencies:** NSR-001, PRM-040, BIL-003.
- **Acceptance:**
  - [ ] Scheme changes audited.
  - [ ] Full numbers everywhere.
  - [ ] Honest preview.
- **Test plan:** a switch-and-issue test.
- **Sources:** our design.
- **Baseline:** `[ ]` no series audit or preview exists.
- **Arabic and RTL:** The preview and mail are translated; numbers keep western digits.
