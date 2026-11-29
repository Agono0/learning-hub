# 14.70 An "other" option with free text

Header: repo read at branch head `4e72dc11` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the last option in every honest choice question: "Other", with a place to say what it is. Choice fields are FFM-002's family; responses are FRS-001's family; export is FRS-007.

Read in the tree before writing:

- FFM-002.2 covers choice fields; nothing there lets a respondent escape the offered list. A list without an escape forces wrong answers, and a wrong answer counted is worse than no answer.

### OTO-001 A choice question can offer "Other" with a text input that appears on selection and is required when chosen

- **Parent / sub-features:** root of 14.70, in FFM-002's choice family. Children OTO-002 (storage and counting), OTO-003 (display and export).
- **What it does:** The owner toggles an "Other" option on a dropdown, radio or checkbox question; choosing it reveals a text input whose content is required to submit with that choice.
- **Rules and edge cases:**
  - 1. The "Other" label is editable by the owner and translated like any choice label, because "Other" is a word the respondent reads, not a constant of the universe.
  - 2. The text input appears only when "Other" is selected and is required then, with the field's own error words per FFM-002, because an empty "Other" is a non-answer wearing a valid one's clothes.
  - 3. On a multi-select (checkbox) question, "Other" can coexist with ordinary choices, and the text belongs to the "Other" pick only, because respondents are genuinely "A and something else" more often than forms admit.
  - 4. The text carries the ordinary character limit of a short text field, stated when hit, because "Other" is a label, not an essay box (FFM-002.1's family owns long text).
  - 5. A test selects "Other", leaves the text empty and asserts the refusal; fills it and asserts acceptance.
  - 6. A test combines "Other" with ordinary picks on a checkbox question.
- **Data:** the response value stores the choice id plus the other-text in the existing payload; no new table.
- **API and events:** the response submit path with the field's error codes.
- **UI:** the toggle in the question settings and the revealed input on the form.
- **Repo placement:** core `packages/core/src/forms/fields.ts` (`new`), tests (`new`).
- **Dependencies:** FFM-002, FFM-003, FRS-001.
- **Acceptance:**
  - [ ] Owner toggle with editable label.
  - [ ] Text required only when "Other" is chosen.
  - [ ] Multi-select coexistence.
- **Test plan:** a required-text test; a multi-select test.
- **Sources:** our design.
- **Baseline:** `[ ]` no "Other" option exists on choice fields.
- **Arabic and RTL:** The label and input mirror, and the input accepts any script.

### OTO-002 "Other" answers count as their own value, never silently folded into the nearest listed choice

- **Parent / sub-features:** OTO-001. Children OTO-002.1 (counting), OTO-002.2 (grouping).
- **What it does:** In the response summary, "Other" is its own bucket with its texts listed; the owner can recode an other-text into a listed choice, which changes grouping, not the stored answer.
- **Rules and edge cases:**
  - 1. The summary counts "Other" separately and lists the distinct texts with counts, because the whole point of the escape is learning what the list missed, and a folded count hides exactly that signal.
  - 2. Recoding maps an other-text to a listed choice for display and summary, stored as an owner-side mapping, never by editing the stored answer, per the response record's append-only discipline, because the respondent's words are the evidence.
  - 3. A recode is reversible and the mapping says who made it and when, because grouping is judgment and judgment gets second thoughts.
  - 4. Duplicate other-texts differing only in case or whitespace group together in the summary, with one shown spelling, because "Cairo", "cairo" and "cairo " are one answer and forty-seven variants of it are noise.
  - 5. A test submits variants and asserts the grouped count.
  - 6. A test recodes and asserts the summary changes and the stored answer does not.
- **Data:** the recode mapping on the field definition (`new` map, no new table).
- **API and events:** the summary read path. Event `form.choice_recoded`.
- **UI:** the summary's "Other" bucket with its texts and the recode action.
- **Repo placement:** the summary beside FRS-002's family (`new`), tests (`new`).
- **Dependencies:** OTO-001, FRS-002.
- **Acceptance:**
  - [ ] "Other" is its own bucket.
  - [ ] Recode is a mapping, never an edit.
  - [ ] Sensible grouping of variants.
- **Test plan:** a grouping test; a recode test.
- **Sources:** our design.
- **Baseline:** `[ ]` no other-text counting exists.
- **Arabic and RTL:** The bucket and texts mirror; grouping is script-aware so Arabic variants fold too.

### OTO-003 Export carries both the choice and the other-text as separate columns, recode noted apart

- **Parent / sub-features:** OTO-001. Children OTO-003.1 (the columns), OTO-003.2 (the recode note).
- **What it does:** The export writes the submitted choice and the raw other-text as two columns; when a recode mapping exists, a third stated column carries the recoded value.
- **Rules and edge cases:**
  - 1. The raw answer column always carries what the respondent sent, per FRS-007's plain-values discipline, because export is the record and the record is not the place for our groupings.
  - 2. The recoded column appears only when a mapping exists and is labeled as owner-grouped, because a downstream reader must be able to tell the respondent's words from the owner's tidying.
  - 3. The mapping itself exports as its own small table beside the main file, per the export family's stated-contents rule, because a recode without its mapping is a number with a secret.
  - 4. A test exports with and without a mapping and asserts the column shapes.
- **Data:** no new storage.
- **API and events:** the export read path.
- **UI:** the export columns.
- **Repo placement:** export shaping beside FRS-007, tests (`new`).
- **Dependencies:** OTO-001, OTO-002, FRS-007.
- **Acceptance:**
  - [ ] Raw and recoded kept apart.
  - [ ] The mapping travels with the export.
- **Test plan:** an export-shape test.
- **Sources:** our design.
- **Baseline:** `[ ]` no other-text export shape exists.
- **Arabic and RTL:** Column headers are translated and stable per the export family's rule.
