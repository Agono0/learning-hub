# 14.33 A scored form with an answer key

Header: repo read at branch head `5f815567` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns a form that grades itself: an owner marks the right answers, and each submission gets a score. The builder and field types are `02-form-builder-and-fields.md` (FFM-001's family); validation is FFM-003; submissions are `03-form-publishing-and-responses.md` (FRS-001's family); the confirmation page is `26-the-confirmation-page-after-submit.md`. The quiz in site play mode (`04-public-sites-and-wikis.md`) saves nothing; this file's scores are saved, and that difference is stated where they could be confused.

Read in the tree before writing:

- Forms and submissions live in the form tables with `forms.settings` JSON; the answer key rides the form's settings (`new` field), the score rides the submission row (`new` column), migration number placeholder.
- FFM-003 owns validation; a scored question is still validated as a submission first, and scoring happens after a valid submit, never instead of it.
- The response export is FRS-007's family; the score joins it as one more column under its existing rules.

### QZK-001 The owner marks correct answers on choice fields, per language-neutral key

- **Parent / sub-features:** root of 14.33. Children QZK-002 (the score), QZK-003 (what the respondent sees).
- **What it does:** In the builder, each single-choice, multiple-choice or dropdown field can carry an answer key: which choices are right and how many points the question is worth.
- **Rules and edge cases:**
  - 1. Only fields with a fixed choice set can be keyed, stated in the builder, because keying a free-text field would pretend spelling is understanding.
  - 2. A multiple-choice key is all-or-nothing or partial per question, the owner's stated choice per field, and the builder shows both modes with an example before the first one is set.
  - 3. Points are per field with a stated default, and the builder shows the running total, so the owner always knows what the form is out of.
  - 4. The key lives with the field's definition, so a translated form (MLT-001's family) scores every language with the same key, and translating never forks the answers.
  - 5. A keyed form can mix keyed and unkeyed fields; the unkeyed ones collect answers as usual and simply add no points, stated in the builder.
  - 6. Changing a key after responses exist rescores nothing retroactively; the change applies from the next submission, and the builder says so on save, because rewriting recorded scores is rewriting history.
  - 7. A test builds a keyed form in two languages and asserts one key scores both.
  - 8. A test changes a key after a submission and asserts the old score stands.
- **Data:** `forms.settings.answer_key` (`new` field in settings JSON), migration number placeholder.
- **API and events:** part of the builder save route. Events `form.answer_key.changed`.
- **UI:** the key editor on choice fields with the running total.
- **Repo placement:** core `packages/core/src/forms/scoring.ts` (`new`), builder (`new`), tests (`new`).
- **Dependencies:** FFM-001, FFM-003, MLT-001.
- **Acceptance:**
  - [ ] Only fixed-choice fields can be keyed, stated.
  - [ ] All-or-nothing or partial per field, with examples.
  - [ ] The running total is always visible.
  - [ ] One key serves every language.
  - [ ] Key changes never rescore the past, stated on save.
- **Test plan:** a mixed-form test; a language test; a no-retroactive test.
- **Sources:** our design.
- **Baseline:** `[ ]` no answer key exists.
- **Arabic and RTL:** The key editor is translated; point totals use the locale's digits.

### QZK-002 Scoring happens at submit, is stored on the submission, and exports like any field

- **Parent / sub-features:** QZK-001. Children QZK-002.1 (the computation), QZK-002.2 (the record).
- **What it does:** A valid submission to a keyed form is scored against the key; the score and the maximum are stored on the submission row and travel with it everywhere submissions go.
- **Rules and edge cases:**
  - 1. Scoring runs after validation passes (FFM-003) and before the confirmation renders, so the confirmation can show the score without a second write.
  - 2. The stored values are the points earned and the points possible, never only a percentage, because a percentage alone cannot be re-checked.
  - 3. A form with no keyed fields stores no score columns at all, so unscored forms never carry a stray zero that reads as a failing grade.
  - 4. The inbox row (FRS-002's family) and the export (FRS-007's family) carry the score as ordinary columns, under their existing rules, with no new surfaces.
  - 5. An edited submission (FRS-009's family) is rescored on edit, and both scores are kept with the versions, because the owner's record must show what was scored when.
  - 6. A withdrawn or deleted response takes its score with it under those files' own rules; scoring adds no retention of its own.
  - 7. A test submits known answers and asserts the stored points and maximum.
  - 8. A test edits a submission and asserts both scores survive.
  - 9. A test exports and asserts the score columns.
- **Data:** `submissions.score_points, submissions.score_max` (`new` columns), migration number placeholder.
- **API and events:** part of the submit route. Events `form.submission.scored`.
- **UI:** the score column in the inbox.
- **Repo placement:** core `packages/core/src/forms/scoring.ts` (`new`), tests (`new`).
- **Dependencies:** QZK-001, FFM-003, FRS-002, FRS-009.
- **Acceptance:**
  - [ ] Scoring runs after validation, before confirmation.
  - [ ] Points and maximum are stored, never only a percentage.
  - [ ] Unkeyed forms store nothing.
  - [ ] Edits rescore and keep both versions.
  - [ ] Withdrawal and deletion rules are unchanged.
- **Test plan:** a scoring test; an edit-rescore test; an export test.
- **Sources:** our design.
- **Baseline:** `[ ]` no scoring exists.
- **Arabic and RTL:** The score column header is translated; numbers use the locale's digits.

### QZK-003 The respondent sees their score only when the owner allows it, and never the key

- **Parent / sub-features:** QZK-001. Children QZK-003.1 (the setting), QZK-003.2 (the boundary).
- **What it does:** The owner chooses whether the confirmation page shows the score; whatever the choice, the confirmation never reveals which answers were right.
- **Rules and edge cases:**
  - 1. Showing the score is a form setting, off by default, because a form that grades without being asked is a nasty surprise at the end of a survey.
  - 2. When shown, the confirmation (26's file) renders the points and the maximum in the respondent's language, beside the reference, under that file's layout rules.
  - 3. The key itself is never rendered to a respondent: not on the confirmation, not in the receipt (RCP-002's family), not in the page source, because an answer key in the HTML is an answer key in the wild.
  - 4. The owner's choice applies to every respondent equally; there is no per-respondent reveal, because selective revelation is a fairness problem, not a feature.
  - 5. A scored form states nothing about passing; any pass mark is the owner's own text in the confirmation message (26's file), never a computed verdict, because the product does not know what the points mean.
  - 6. A test asserts the score renders when on and is absent when off, including from the page source.
  - 7. A test asserts no key material appears in any respondent-facing output.
- **Data:** `forms.settings.show_score` (`new` field), migration number placeholder.
- **API and events:** part of the form settings route. No new events.
- **UI:** the setting and the confirmation rendering.
- **Repo placement:** core `packages/core/src/forms/scoring.ts` (`new`), confirmation (`new`), tests (`new`).
- **Dependencies:** QZK-001, QZK-002, RCP-002.
- **Acceptance:**
  - [ ] Score display is off by default.
  - [ ] When on, points and maximum render in the respondent's language.
  - [ ] The key never reaches respondent output, page source included.
  - [ ] No computed pass or fail verdict.
- **Test plan:** an on-off test with source inspection; a key-leak test.
- **Sources:** our design.
- **Baseline:** `[ ]` no score display exists.
- **Arabic and RTL:** The score line is translated; the key's secrecy holds in every language.
