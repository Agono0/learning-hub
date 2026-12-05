# 14.96 A calculated total on a form

Header: repo read at branch head `f0c77b63` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns a field that computes a number from the respondent's other answers, like an order form's running total. It is not a quiz: grading against an answer key is `33-a-scored-form-with-an-answer-key.md`, and the money field is `69-a-money-field.md`.

Read in the tree before writing:

- `apps/forms-renderer/` for where live values are computed
- `packages/db/migrations/` for the migration placeholder

### CLC-001 A calculated field adds, multiplies and counts other answers, live, with the formula visible to the owner

- **Parent / sub-features:** FFM-001. Children CLC-001.1 (the formula), CLC-001.2 (display).
- **What it does:** An owner adds a calculated field that derives its value from number, money, rating and choice answers, so an order form can show its total before submit.
- **Rules and edge cases:**
  - 1. The formula is built in a picker, not typed: pick an operation (sum, product, count of selected, difference), pick the source fields, done. Free-form expressions are out of scope, because a formula language is a support burden and an injection surface for one feature's sake.
  - 2. Sources are number, money (69's family), rating, and choice fields with per-option values; a source of any other type is refused in the picker.
  - 3. The value updates live as the respondent answers, before submit, because a total that appears only after submit is a receipt, not a calculator.
  - 4. An unanswered source counts as zero, and the field shows which sources are still empty on hover or focus, so a total of zero is never mistaken for a real quote.
  - 5. Currency mixing is refused: a formula over money fields in one currency only, taken from the form's currency, because silent conversion is a lie with extra steps.
  - 6. The computed value is stored on the submission at submit time, not recomputed on read, so a later formula edit does not rewrite history; the stored value carries the formula version it came from.
  - 7. A calculated field cannot be required, has no respondent input, and cannot be a source for another calculated field, because chained formulas are where debugging goes to die.
  - 8. Rounding is to the currency's minor unit, half up, stated in the owner's formula preview, because rounding that differs between screen and storage is a dispute generator.
  - 9. The field appears in the response table, CSV export (FRS-007) and xlsx export (XLS-001) as a number, with the currency symbol in the header, never baked into the cell text.
  - 10. Deleting a source field is refused until the formula is edited, matching the dependency rule for internal notes (IFN-001), because a formula pointing nowhere computes nonsense silently.
- **Data:** the formula definition in `forms.settings jsonb` (`new` key) with a version number; the computed value as a `numeric` on the submission row (`new`, migration placeholder 080).
- **API and events:** none new; the value ships with the submission payload.
- **UI:** a Calculated field type in the picker with the formula builder; respondent side, a read-only figure that updates as they answer.
- **Repo placement:** evaluation in a pure function under `packages/forms-logic/` (`new`); rendering in `apps/forms-renderer/`.
- **Dependencies:** FFM-003 for validation order; the money field family of 69; FRS-007 and XLS-001 for exports; IFN-001 for the dependency-refusal pattern.
- **Acceptance:**
  - [ ] Only the four source types are allowed, with same-currency enforcement.
  - [ ] The stored value carries its formula version and is never recomputed on read.
  - [ ] The field exports as a number in CSV and xlsx.
- **Test plan:** a live-update test; an unanswered-source test; a version-preservation test after a formula edit; a rounding test at the half-unit boundary.
- **Sources:** our design; order-form totals are the common case (research: forms research file's order-form notes, [ ] confirm the exact file before citing it in acceptance).
- **Baseline:** [ ] verify the submission row has room for the numeric column and that exports pick up new submission columns without per-column code.
- **Arabic and RTL:** the figure uses the locale's digits and the currency symbol's conventional placement; the formula builder's operation names are localized but the stored formula keeps English identifiers.
