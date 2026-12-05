# 14.53 An "Other" option with free text

Header: repo read at branch head `d24e5a05` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the write-in choice: a choice field's last option that opens a short text box. Choice fields are FFM-002's family in `02-form-builder-and-fields.md`; validation is FFM-003; the inbox and exports are FRS-002 and FRS-007's families; the live results page's aggregate shapes are LRP-002's family.

Read in the tree before writing:

- FFM-002's choice-field contract gains one stated option kind; the stored answer stays one value per the field-type contract, with the write-in text attached in a stated shape.
- QZK-001's scored forms never carry a write-in, because an answer key cannot score words it has never seen; this file states that exclusion.
- LRP-002's free-text ban applies to the write-in text on public aggregates: the count of "Other" may show, the words never do.

### OTH-001 A choice field can offer an "Other" option whose answer is the respondent's own short text

- **Parent / sub-features:** root of 14.53. Children OTH-002 (the stored shape), OTH-003 (what the owner and the aggregates see).
- **What it does:** The owner can add an "Other" option to single- and multiple-choice fields; choosing it opens a short text box, and the answer stores the choice plus the text.
- **Rules and edge cases:**
  - 1. The write-in text is one short field with a stated length bound, validated by the same schema as every field (FFM-003), because "Other" is where respondents put what the owner did not foresee, not an essay box.
  - 2. The option's label is the locale's word for "Other" by default and editable by the owner, in every language the form runs (23's file), because a fixed English "Other" on an Arabic form is a small betrayal of the whole point.
  - 3. Choosing "Other" and leaving the text empty is stated behavior: on a required field it fails validation, on an optional one it stores the choice with empty text, because the two must never silently mean the same thing.
  - 4. Scored forms (QZK-001's family) cannot carry a write-in option: the builder refuses with the reason, because a key cannot mark words it has never seen, and a silent zero is a punishment, not a score.
  - 5. The write-in appears wherever the answer appears: the inbox, the exports, the receipt email (28's file) and the printed sheet (RPP-001's family), always as the choice plus the text, never the text alone, because text alone reads as a named option the form never had.
  - 6. A test submits write-ins and asserts the stored shape and the length bound.
  - 7. A test builds a scored form with "Other" and asserts the refusal.
  - 8. A test submits an empty write-in on required and optional fields and asserts the two stated outcomes.
- **Data:** the answer stores `{ option: 'other', text }` in the response's field payload (FFM-001's write path).
- **API and events:** the form submit path. No new events.
- **UI:** the builder's choice editor gains the "Other" toggle; the submitter's field gains the write-in box.
- **Repo placement:** core `packages/core/src/forms/fields/choice-other.ts` (`new`), `apps/flutter` widgets (`new`), tests (`new`).
- **Dependencies:** FFM-002, FFM-003, QZK-001.
- **Acceptance:**
  - [ ] A bounded, schema-validated write-in.
  - [ ] An editable, translated label.
  - [ ] Required and optional empties differ, stated.
  - [ ] Scored forms refuse with the reason.
- **Test plan:** a shape test; a refusal test; an empty test.
- **Sources:** our design.
- **Baseline:** `[ ]` no write-in option exists on choice fields.
- **Arabic and RTL:** The label and box mirror; the default label is translated.

### OTH-002 The stored answer keeps the choice and the text as two facts, so counts stay honest

- **Parent / sub-features:** OTH-001. Children OTH-002.1 (the counting rule), OTH-002.2 (the export shape).
- **What it does:** "Other" counts as its own option in every count; the write-in texts ride along as data, never as options, so a form's results never sprout phantom choices.
- **Rules and edge cases:**
  - 1. Counts and distributions treat "Other" as one option regardless of what the texts say: five different write-ins are five "Other," because counting the texts as options would let one respondent invent a category.
  - 2. The export (FRS-007's family) carries the choice and the text in the documented column shape, so an analyst can read the write-ins without breaking the counts.
  - 3. The inbox can filter to the "Other" answers and show their texts as a list for the owner's eyes, because the write-ins are how the owner learns the option set is wrong, and that learning is the feature.
  - 4. A multiple-choice field with "Other" stores the picked options plus the write-in, and the count rules apply per option, per FFM-002's multiple-choice contract.
  - 5. A test counts a distribution with mixed write-ins and asserts the single "Other" bucket.
  - 6. A test exports and asserts the documented shape.
  - 7. A test filters the inbox to write-ins.
- **Data:** none beyond OTH-001.
- **API and events:** the inbox and export read paths. No new events.
- **UI:** the inbox's write-in list.
- **Repo placement:** core `packages/core/src/forms/fields/choice-other.ts` (`new`), tests (`new`).
- **Dependencies:** OTH-001, FRS-002, FRS-007.
- **Acceptance:**
  - [ ] One "Other" bucket in every count.
  - [ ] The export carries choice and text.
  - [ ] The inbox lists write-ins for the owner.
- **Test plan:** a count test; an export test; a filter test.
- **Sources:** our design.
- **Baseline:** `[ ]` no write-in counting exists.
- **Arabic and RTL:** The list is translated; texts keep their own direction.

### OTH-003 Write-in texts never reach public surfaces, and the owner is told why at build time

- **Parent / sub-features:** OTH-001. Children OTH-003.1 (the public boundary), OTH-003.2 (the build-time note).
- **What it does:** Public aggregates show the "Other" count and never the texts; the builder says so when the option is added, so the privacy rule is learned before it is needed.
- **Rules and edge cases:**
  - 1. On the live results page (LRP-002's family) and any public surface, "Other" shows as a count only, per LRP-001's structural rule that free text never renders publicly, because one write-in sentence can name its writer.
  - 2. The builder states the rule when the "Other" option is added: texts are visible to the owner only, because a respondent writing "the manager of the north branch" deserves that the boundary was a design, not an accident.
  - 3. The respondent's own receipt (28's file) carries their own write-in back to them, because their words are theirs to keep; the public boundary governs everyone else's eyes.
  - 4. An automation (AUE-001's family) that reads response fields can read the write-in like any field, and its actions inherit the same publication boundaries, because automation is the owner's hands, not a new audience.
  - 5. A test publishes results and asserts the count-only "Other."
  - 6. A test asserts the receipt carries the write-in.
- **Data:** none.
- **API and events:** none.
- **UI:** the builder's note and the public aggregate's count-only row.
- **Repo placement:** core `packages/core/src/forms/fields/choice-other.ts` (`new`), tests (`new`).
- **Dependencies:** OTH-001, LRP-001, AUE-001.
- **Acceptance:**
  - [ ] Public surfaces show counts only.
  - [ ] The builder teaches the rule at add time.
  - [ ] The respondent's receipt keeps their words.
  - [ ] Automations inherit the boundaries.
- **Test plan:** a public test; a receipt test.
- **Sources:** our design.
- **Baseline:** `[ ]` no write-in boundary exists.
- **Arabic and RTL:** The builder's note is translated.
