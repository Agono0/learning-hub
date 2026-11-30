# 14.104 A rating scale field

Header: repo read at branch head `ddcf0ddf` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the rating question: a row of stars or a numbered scale the respondent taps once. The core field types are `02-form-builder-and-fields.md` (FFM-002); ranking is `48-a-ranking-question-field.md`, which orders items and is a different act; the calculated field that can read a rating is `96-a-calculated-total-on-a-form.md` (CLC-001).

Read in the tree before writing:

- `02-form-builder-and-fields.md` (FFM-002, FFM-003) for the field model and validation

### RSF-001 A rating field is a stated scale with a stated shape, answered in one tap

- **Parent / sub-features:** FFM-002. Children RSF-001.1 (the scale), RSF-001.2 (the answer).
- **What it does:** The owner adds a rating question with a scale of 3 to 10 points, shown as stars, numbers or a labeled bar; the respondent picks one point.
- **Rules and edge cases:**
  - 1. The scale length is the owner's choice from 3 to 10, set at creation; changing it later is a field edit that existing answers survive, with the old answers carrying the scale they were given on, because a 4 on five stars is not a 4 on ten.
  - 2. The shape is stars, numbers, or a bar with labeled ends; the owner picks once per field, and the ends' labels are short owner text, optional, because "very bad to very good" is the owner's sentence to write.
  - 3. There is no zero and no half step: the answer is one whole point of the scale, because half-stars are precision theater and a zero option is a different question (an NPS, which this field deliberately is not).
  - 4. The answer stores the numeric position and the scale length, so every stored value is self-describing.
  - 5. The response summary shows the average with the answer count and the distribution, never the average alone, because a 4.9 over three answers is a different fact than over three hundred.
  - 6. The field cannot be required-with-a-default; there is no default answer, because a pre-lit star is an answer the owner gave.
  - 7. Exports (FRS-007, XLS-001) carry the number and the scale length in the header, as numbers, never star glyphs.
  - 8. The calculated field (CLC-001) may use a rating as a number source, reading the stored position.
  - 9. On small screens the scale wraps as a vertical list of the same points, never a shrunk row that invites the wrong tap.
  - 10. A test asserts a stored answer keeps its scale length across a later scale edit.
- **Data:** the scale config rides the field's rules JSON (FFM-002's shape); the answer stores position and scale on the response's field value (`new` value shape, no migration beyond the rules schema note).
- **API and events:** none new; the field schema declares its type per FFM-002.
- **UI:** the field in the picker; the respondent's one-tap row; the summary's distribution bar.
- **Repo placement:** the field schema next to the others (`packages/core` forms lane, `new` type); the input component in `apps/web` (`new`).
- **Dependencies:** FFM-002, FFM-003; FRS-007 and XLS-001 for exports; CLC-001 for the calc source.
- **Acceptance:**
  - [ ] One whole point, no zero, no halves, stored with its scale.
  - [ ] The summary pairs the average with count and distribution.
  - [ ] Exports carry numbers, not glyphs.
- **Test plan:** a scale-edit preservation test; a distribution-render test; an export-shape test.
- **Sources:** our design; the scale bounds follow ordinary survey practice.
- **Baseline:** [ ] verify the field-value storage accepts the position-plus-scale shape.
- **Arabic and RTL:** the scale runs right to left with the high end on the reading-start side, and the end labels mirror; stars keep their direction-independent shape.

### RSF-002 The rating field is not a recommendation score and says so when an owner asks for one

- **Parent / sub-features:** RSF-001.
- **What it does:** An owner who wants a 0-to-10 recommend question gets a stated answer: use the number field with limits or an external survey tool, because the recommend score is a methodology with a trademarked shape, not a scale.
- **Rules and edge cases:**
  - 1. The builder's help text for the rating field states what it is not, in one line, because the mislabeled question produces numbers nobody can act on.
  - 2. The analytics surface never computes a promoter-detractor figure from rating fields, because a recomputed score from the wrong instrument is a false number with our name on it.
  - 3. Nothing in the field's UI or exports uses the trademarked term; the help text names it only to say it is not this.
- **Data:** none.
- **API and events:** none.
- **UI:** the help line in the field's settings.
- **Repo placement:** the copy in the field editor (`new` string).
- **Dependencies:** RSF-001.
- **Acceptance:**
  - [ ] The not-a-recommend-score line is present and the analytics surface abstains.
- **Test plan:** a copy-presence test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the help line is localized in full.
