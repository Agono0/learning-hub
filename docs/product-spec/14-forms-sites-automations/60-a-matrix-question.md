# 14.60 A matrix question

Header: repo read at branch head `49ec9bc5` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the grid question: several rows, one set of columns, one pick per row (or per cell). Field types are FFM-002's family in `02-form-builder-and-fields.md`; validation is FFM-003; accessibility is FFM-007; aggregates are FAN's and LRP-002's families.

Read in the tree before writing:

- FFM-002's field-type contract decides the stored shape: a matrix answer is one value per row, keyed by row id, validated as a unit, because a matrix stored as loose cells is a form inside a form and every tool downstream pays for it.
- The grid is the hardest field to keep accessible and small-screen-honest; FFM-007's rules apply and this file states the row-at-a-time reading as a first-class path, not a fallback apology.
- Aggregates count per row and per option, per LRP-002's closed shape set; the matrix adds no new public shape.

### MTX-001 A matrix question is rows by columns: one stated pick per row (or per cell), stored as one value per row

- **Parent / sub-features:** root of 14.60. Children MTX-002 (the respondent's paths), MTX-003 (what the owner and the aggregates see).
- **What it does:** The owner builds a grid of rows (the statements) and columns (the scale); the respondent answers per row; the stored answer is a map of row id to column id, validated as a unit.
- **Rules and edge cases:**
  - 1. The answer's shape is one entry per row: row id to column id, with the mode stated: one pick per row, or one pick per cell (multiple columns per row allowed), because the two modes answer different questions and the schema must know which it holds (FFM-003's one-schema rule).
  - 2. Rows and columns are bounded at stated maximums, shown in the builder, because a twelve-by-nine grid is a questionnaire wearing one question's coat, and respondents abandon it on the second row.
  - 3. A required matrix requires every row answered, stated; a partially-answered optional matrix stores only the answered rows, never defaults, because an unanswered row stored as a neutral pick is fabricated opinion (the same rule as OTH-001's untouched optionals).
  - 4. Row and column labels carry the same text, locale and per-language rules as every label (23's file), because a grid is where mixed-direction text goes to break, and it must not.
  - 5. Scored forms never carry a matrix: the builder refuses with the reason, per QZK-001's key model (one key per question), because a matrix is many questions sharing a header, and a per-row key model is a new feature, not a corner of this one.
  - 6. A test submits each mode and asserts the stored shape and the required-row rule.
  - 7. A test asserts the bounds in the builder.
  - 8. A test builds a scored matrix and asserts the refusal.
- **Data:** the answer stores `{ rowId: columnId }` (single mode) or `{ rowId: [columnId] }` (cells mode) in the response's field payload.
- **API and events:** the form submit path. No new events.
- **UI:** the builder's matrix editor with its row and column lists and mode choice.
- **Repo placement:** core `packages/core/src/forms/fields/matrix.ts` (`new`), `apps/flutter` widgets (`new`), tests (`new`).
- **Dependencies:** FFM-002, FFM-003, QZK-001.
- **Acceptance:**
  - [ ] Two stated modes, one schema.
  - [ ] Stated row and column bounds.
  - [ ] Required means every row; optional stores no defaults.
  - [ ] Scored forms refuse with the reason.
- **Test plan:** a mode test; a bounds test; a refusal test.
- **Sources:** our design.
- **Baseline:** `[ ]` no matrix type exists in FFM-002's list.
- **Arabic and RTL:** The grid mirrors; labels keep their own direction.

### MTX-002 The respondent answers row by row: a grid where it fits, one row at a time where it does not

- **Parent / sub-features:** MTX-001. Children MTX-002.1 (the two paths), MTX-002.2 (the position-keeping rules).
- **What it does:** On a wide screen the matrix renders as a grid with sticky column headers; on a narrow screen or under assistive technology it renders one row at a time with the column labels repeated, and the two paths store identically.
- **Rules and edge cases:**
  - 1. The two renderings are two views of one field with one stored shape, per FFM-007's rule that accessibility is the field, not a mode, because a row-at-a-time path that stores differently is a second question with the same name.
  - 2. Column labels repeat on every row in the row-at-a-time path and stay sticky on the grid, per the position-numbers-always-visible discipline of RNK-002, because a scale whose labels scrolled away is a guessing game with radio buttons.
  - 3. The respondent can change any pick freely before submit, and the grid never auto-advances, because an auto-advancing grid answers rows by accident and calls it flow.
  - 4. Keyboard operation covers both paths fully, with visible focus, per FFM-007, because a grid is exactly where keyboard users get stranded.
  - 5. A test completes the field on both paths and asserts identical stored shapes.
  - 6. A test completes it by keyboard alone.
  - 7. A test asserts no auto-advance.
- **Data:** none beyond MTX-001.
- **API and events:** none.
- **UI:** the grid and the row-at-a-time views.
- **Repo placement:** `apps/flutter` submitter widgets (`new`), tests (`new`).
- **Dependencies:** MTX-001, FFM-007, RNK-002.
- **Acceptance:**
  - [ ] Two paths, one stored shape.
  - [ ] Labels never scroll away.
  - [ ] No auto-advance.
  - [ ] Full keyboard operation.
- **Test plan:** a two-paths test; a keyboard test.
- **Sources:** our design.
- **Baseline:** `[ ]` no matrix rendering exists.
- **Arabic and RTL:** Both paths mirror.

### MTX-003 The owner sees per-row distributions, and public surfaces show the same, per the closed shape set

- **Parent / sub-features:** MTX-001. Children MTX-003.1 (the inbox and export), MTX-003.2 (the aggregate).
- **What it does:** The inbox shows each response's grid as rows with their picks; exports carry one column per row; aggregates show each row's distribution over the columns, labeled with the row's words.
- **Rules and edge cases:**
  - 1. The export (FRS-007's family) writes one column per row, named by the field and the row's label, in the documented shape, because a matrix squeezed into one column is a value only a parser could love.
  - 2. The aggregate shape is per-row distributions over the columns, inside LRP-002's closed set, with the minimum-count rule applied per row, because a row with two answers is two people wearing a chart (LRP-001's rule).
  - 3. The inbox's single-response view renders the grid as the respondent answered it, with rows answered and unanswered marked, per RPP-001's stated-blanks honesty.
  - 4. A removed row or column after responses exist follows the versioning rules (FFM-008's family): old answers keep the old labels, because a grid answer without its grid is a coordinate without a map.
  - 5. A test exports and asserts the per-row columns and their naming.
  - 6. A test aggregates and asserts the per-row distributions with the minimum rule.
  - 7. A test removes a row and asserts old answers keep their labels.
- **Data:** none beyond MTX-001.
- **API and events:** the inbox and export read paths. No new events.
- **UI:** the inbox's grid view and the aggregate block.
- **Repo placement:** core `packages/core/src/forms/fields/matrix.ts` (`new`), tests (`new`).
- **Dependencies:** MTX-001, FRS-007, LRP-001, LRP-002, FFM-008.
- **Acceptance:**
  - [ ] One export column per row, documented.
  - [ ] Per-row distributions with the minimum rule.
  - [ ] Unanswered rows are marked.
  - [ ] Old answers keep old labels.
- **Test plan:** an export test; an aggregate test; a versioning test.
- **Sources:** our design.
- **Baseline:** `[ ]` no matrix presentation exists.
- **Arabic and RTL:** The views mirror; labels translate per the form's rules.
