# 14.80 A matrix question

Header: repo read at branch head `ddb9e9af` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the grid question: several rows sharing one set of column choices. Choice fields are FFM-002.2's family; required rules are FFM-003's family; the response views are FRS-002's family.

Read in the tree before writing:

- Nothing in FFM-002's list owns a rows-by-columns answer; a matrix is several questions sharing a scale, and flattening it into separate questions would multiply the owner's work and the respondent's scrolling.

### MAT-001 A matrix field captures one choice per row from a shared set of columns, stored as stated cell values

- **Parent / sub-features:** root of 14.80, in FFM-002's field-picker family. Children MAT-002 (display on small screens), MAT-003 (scoring and export).
- **What it does:** The owner writes the rows and the columns; the respondent picks one column per row (or several, if the owner allows multiple per row); the answer stores each row's chosen column key.
- **Rules and edge cases:**
  - 1. Rows and columns are ordered lists with stable keys, per the choice-field stability rule (FFM-002.2's family), because labels edit and stored answers must not rot.
  - 2. One choice per row by default; multiple per row is an explicit field setting stated on the editor, because the two shapes have different validation, different display and different export, and a silent mixture is unanswerable data.
  - 3. A row can be marked optional inside a required matrix, and the matrix's own required rule (FFM-003) means every non-optional row answered, because "required grid" cannot mean "guess for the rows that do not apply" - a "not applicable" row state is the owner's to add as a column, not the respondent's to fake.
  - 4. Row and column counts carry stated caps (in the tens), because a 40-by-40 matrix is a spreadsheet wearing a form's clothes and renders as a wall on every screen.
  - 5. A test answers a matrix, asserts the stored cell keys, and asserts the required-rows error names the unanswered rows.
- **Data:** the response payload stores row-key to column-key pairs (or lists) under the field key; no new table.
- **API and events:** the response submit path with the matrix error codes.
- **UI:** the grid on the form, the rows/columns editor.
- **Repo placement:** core `packages/core/src/forms/fields.ts` (`new`), tests (`new`).
- **Dependencies:** FFM-002, FFM-003, FRS-001.
- **Acceptance:**
  - [ ] Stable row and column keys.
  - [ ] Single or multiple per row, explicit.
  - [ ] Required means all non-optional rows.
- **Test plan:** an answer-and-required test.
- **Sources:** our design.
- **Baseline:** `[ ]` no matrix type exists in FFM-002's list.
- **Arabic and RTL:** The grid mirrors with row labels on the right, per the field family's RTL rule.

### MAT-002 On a phone the matrix becomes one question per row, and never a sideways-scrollable table

- **Parent / sub-features:** MAT-001. Children MAT-002.1 (the narrow-screen rule), MAT-002.2 (continuity across widths).
- **What it does:** Below a stated width the matrix renders each row as its own single-choice question with the column labels as options; the stored shape does not change.
- **Rules and edge cases:**
  - 1. The breakpoint is stated and the choice of per-row rendering is automatic, because a horizontal-scroll grid on a phone is answered by nobody and abandoned by many.
  - 2. Answers entered at one width appear correctly at the other: switching renderers never loses or re-asks an answered row, because a respondent rotating their phone mid-answer is a normal event, not an error path.
  - 3. The per-row renderer keeps the column order and labels exactly, because rewording options between widths is how one respondent answers "good" and another answers "good (row view)".
  - 4. Column headers repeat within the per-row view as the option labels themselves, stated once in the entry, because a phone has no header row to keep in view.
  - 5. A test answers rows at both widths and asserts one stored answer per row throughout.
- **Data:** no new storage.
- **API and events:** none; client rendering.
- **UI:** the two renderers and the breakpoint.
- **Repo placement:** the form renderer beside FRS-001's family, tests (`new`).
- **Dependencies:** MAT-001, FFM-005.
- **Acceptance:**
  - [ ] Per-row rendering below the breakpoint.
  - [ ] No loss across widths.
  - [ ] Identical labels both ways.
- **Test plan:** a width-switch test.
- **Sources:** our design.
- **Baseline:** `[ ]` no narrow-screen matrix behavior exists.
- **Arabic and RTL:** Both renderers mirror; the per-row view stacks naturally.

### MAT-003 A matrix summarizes as one small table per field, and export flattens to one column per row

- **Parent / sub-features:** MAT-001. Children MAT-003.1 (the summary), MAT-003.2 (the export shape).
- **What it does:** The responses summary shows each matrix as a rows-by-columns count table; export writes one column per row with the chosen column key (or keys) as the value.
- **Rules and edge cases:**
  - 1. The summary counts whole choices, never percentages of percentages, and shows the response count under the table, per the summary honesty rule (FRS-002's family), because a matrix summary is the easiest chart in the product to make misleading.
  - 2. Export flattens rows to columns with stable headers naming the row, per the export family's header rule (FRS-007), because a nested structure in a flat export forces every consumer to learn our nesting for one field type.
  - 3. Multiple-per-row cells export as the stated delimiter-joined keys, one delimiter for the whole product, because per-field delimiter whims are how CSV consumers end up with parsing heuristics.
  - 4. Empty rows export as empty cells, never as a placeholder string, because "N/A" invented by the exporter is data nobody entered.
  - 5. A test summarizes and exports a matrix with empty and multiple cells and asserts the shapes.
- **Data:** no new storage.
- **API and events:** the summary and export read paths.
- **UI:** the summary table and the export columns.
- **Repo placement:** core `packages/core/src/forms/summary.ts` (`new`), export shaping beside FRS-007, tests (`new`).
- **Dependencies:** MAT-001, FRS-002, FRS-007.
- **Acceptance:**
  - [ ] Honest count table with n.
  - [ ] One export column per row.
  - [ ] Empties stay empty.
- **Test plan:** a summary-and-export test.
- **Sources:** our design.
- **Baseline:** `[ ]` no matrix summary or export exists.
- **Arabic and RTL:** The summary table mirrors; export headers stay stable.
