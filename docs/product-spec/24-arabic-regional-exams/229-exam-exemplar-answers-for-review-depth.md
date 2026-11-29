# 24.229 Exam exemplar answers for review depth (detailed entries)

Header: repo checked at commit 6875932. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1482+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1482 Exemplar model

- **Parent / sub-features:** Exam rules: Exemplar answers.
- **What it does:** a teacher can add an exemplar answer to an open question.
- **Rules and edge cases:**
  1. Exemplars are the teacher's own text, tested.
  2. They are staff only until released, tested.
  3. They version with the question (ARE-378), tested.
  4. The editor outline (ARE-419) shows them, tested.
  5. Length is limited and shown, tested.
- **Data:** Exemplar rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Exemplar model behavior (unit tests).
  - [ ] Exemplar model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1483 Exemplar release

- **Parent / sub-features:** Exam rules: Exemplar answers.
- **What it does:** release is a separate choice.
- **Rules and edge cases:**
  1. Release follows the release rules (ARE-909), tested.
  2. Review shows it in place (ARE-744), tested.
  3. Release is logged, tested.
  4. Undo is one action until release, tested.
  5. Wording says exemplar, not the only answer, tested.
- **Data:** Release flags.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Exemplar release behavior (unit tests).
  - [ ] Exemplar release display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1484 Exemplar use in marking

- **Parent / sub-features:** Exam rules: Exemplar answers.
- **What it does:** markers see the exemplar beside the answer.
- **Rules and edge cases:**
  1. The view is staff only, tested.
  2. Second marking uses the same view (ARE-363), tested.
  3. No automatic scoring, tested.
  4. Changes are logged, tested.
  5. Substitutes see it within scope (ARE-846), tested.
- **Data:** Marking rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Exemplar use in marking behavior (unit tests).
  - [ ] Exemplar use in marking display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1485 Exemplar duplication

- **Parent / sub-features:** Exam rules: Exemplar answers.
- **What it does:** exemplars travel with copies (ARE-379).
- **Rules and edge cases:**
  1. Copies keep the text, tested.
  2. The copy report lists exemplars, tested.
  3. No cross-workspace copy unless allowed (ARE-585), tested.
  4. Undo is one action, tested.
  5. Archiving keeps them (ARE-474), tested.
- **Data:** Copy records.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Exemplar duplication behavior (unit tests).
  - [ ] Exemplar duplication display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1486 Accessibility

- **Parent / sub-features:** Exam rules: Exemplar answers.
- **What it does:** the feature works with every input method.
- **Rules and edge cases:**
  1. Labelled controls, tested.
  2. Keyboard use is complete, tested.
  3. Screen readers hear each state, tested.
  4. Time extensions apply as in other types, tested.
  5. Direction follows the locale, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Accessibility behavior (unit tests).
  - [ ] Accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1487 Export and import

- **Parent / sub-features:** Exam rules: Exemplar answers.
- **What it does:** the feature's settings travel through export and import.
- **Rules and edge cases:**
  1. Export holds settings only, tested.
  2. No learner data is included, tested.
  3. Import checks values, tested.
  4. Bad rows are listed, not dropped, tested.
  5. The file names the exam and date, tested.
- **Data:** Format entries.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Export and import behavior (unit tests).
  - [ ] Export and import display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
