# 14.90 Exporting responses as a spreadsheet

Header: repo read at branch head `54342bd4` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the spreadsheet (xlsx) shape of a responses export: when CSV is not enough and what the richer file carries. The CSV export is FRS-007's family; download links are IDO-001's family.

Read in the tree before writing:

- FRS-007 owns the CSV: plain values, stable headers, one row per response. A spreadsheet export exists for the owner who sends the file to someone who will never open a CSV, and its rules are about staying data, not becoming a report.

### XLS-001 The owner can export responses as one xlsx workbook: one sheet of data, one sheet of field definitions, no formatting theater

- **Parent / sub-features:** root of 14.90, beside FRS-007. Children XLS-002 (typed cells), XLS-003 (the completeness and header rules).
- **What it does:** The export menu gains an xlsx option: sheet one is the same rows as the CSV, sheet two lists each field with its key, type and label.
- **Rules and edge cases:**
  - 1. Sheet one carries the same rows, same order, same headers as the CSV, per the one-export-one-truth discipline, because a spreadsheet whose rows disagree with the CSV is two exports and zero trusted ones.
  - 2. The field-definitions sheet exists because the CSV's headers are keys: it maps key to label and type, because "what is q_8f3" is the first question every recipient asks.
  - 3. No charts, no conditional formatting, no frozen-header styling beyond a bold header row, because a styled workbook is a report, and reports change hands until nobody knows which file was the data.
  - 4. The same completeness rule as every export applies: all filtered rows or a loud failure, never a silent cap, per CEX-001's discipline.
  - 5. A test exports both formats and asserts identical rows and headers.
- **Data:** reads only.
- **API and events:** the export path with a format parameter. Event `response.exported` carries the format.
- **UI:** the format choice in the export menu.
- **Repo placement:** the export service beside FRS-007, tests (`new`).
- **Dependencies:** FRS-007, IDO-001.
- **Acceptance:**
  - [ ] Same rows and headers as CSV.
  - [ ] Field-definitions sheet.
  - [ ] Complete or loud.
- **Test plan:** a parity test.
- **Sources:** our design.
- **Baseline:** `[ ]` only CSV export exists (FRS-007).
- **Arabic and RTL:** The definitions sheet translates the labels; headers stay stable.

### XLS-002 Cells carry real types: numbers as numbers, dates as dates, and nothing pre-formatted into text

- **Parent / sub-features:** XLS-001. Children XLS-002.1 (the typing rule), XLS-002.2 (the exceptions).
- **What it does:** Numeric, date, duration and money answers land as typed spreadsheet cells with stated formats; everything else is text.
- **Rules and edge cases:**
  - 1. Numbers are numeric cells, never text, because "1,234" as text is how sums silently turn into zero in the recipient's spreadsheet.
  - 2. Dates and times are date-typed cells in UTC with the timezone stated on the definitions sheet, per the export family's time rule, because a date cell carrying a hidden zone is a dispute waiting for a deadline.
  - 3. Durations export as their integer count with the unit on the definitions sheet (DUR-001's rule), because a spreadsheet cell of "1h 30m" is a string every tool must parse.
  - 4. Money cells carry the plain amount with the currency on the definitions sheet, never a currency symbol baked into the cell text, per the money family's plain-values rule (MON-001's family).
  - 5. Free text is text, uninterpreted, because auto-typing user text is how "01234" loses its zero and "1E5" becomes a number.
  - 6. A test exports one field of each type and asserts the cell types and the definitions sheet.
- **Data:** reads only.
- **API and events:** the export path.
- **UI:** the workbook itself.
- **Repo placement:** the export service (`new`), tests (`new`).
- **Dependencies:** XLS-001, DUR-001, MON-001.
- **Acceptance:**
  - [ ] Typed cells per kind.
  - [ ] Timezone and units on the definitions sheet.
  - [ ] Text stays text.
- **Test plan:** a types test.
- **Sources:** our design.
- **Baseline:** `[ ]` no typed export exists.
- **Arabic and RTL:** Values keep their data direction; sheets are left-to-right data tables, stated.

### XLS-003 Big exports stream to a file through the download flow, and the row cap is stated, not discovered

- **Parent / sub-features:** XLS-001. Children XLS-003.1 (the delivery), XLS-003.2 (the cap).
- **What it does:** Large exports build server-side and deliver through the ordinary download-link flow (IDO-001's family); the xlsx row ceiling is stated in the export dialog when it applies.
- **Rules and edge cases:**
  - 1. The build is a server job with the same link flow and expiry as every export, per the one-flow discipline, because a browser-tab export of fifty thousand rows is a frozen tab and a support ticket.
  - 2. The xlsx format's own row ceiling is stated when a filter would exceed it, with the offer to split by date range, because silently truncating at the format's limit is a completeness lie in a costume.
  - 3. Split files follow one stated naming scheme with the range in the name, because "responses (7).xlsx" is how tax season ends in a folder of mysteries.
  - 4. A test exports past the ceiling and asserts the statement, the split and the naming.
- **Data:** the export job row, per IDO-001's family.
- **API and events:** the export job path. Event `response.exported` per file.
- **UI:** the ceiling statement and the split naming.
- **Repo placement:** the export service (`new`), tests (`new`).
- **Dependencies:** XLS-001, IDO-001.
- **Acceptance:**
  - [ ] Server-built, link-delivered.
  - [ ] Ceiling stated with a split offer.
  - [ ] Named splits.
- **Test plan:** a ceiling test.
- **Sources:** our design.
- **Baseline:** `[ ]` no large-export behavior exists for xlsx (no xlsx exists).
- **Arabic and RTL:** The dialog is translated.
