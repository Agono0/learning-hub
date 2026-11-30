# 24.184 Exam practice hint penalty depth (detailed entries)

Header: repo checked at commit eee9603. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1212+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1212 Penalty model

- **Parent / sub-features:** Exam rules: Hint penalty.
- **What it does:** practice hints can cost a small part of the mark.
- **Rules and edge cases:**
  1. Penalty is off by default, tested.
  2. The amount is set by the teacher, tested.
  3. The rule shows before the hint opens, tested.
  4. Hints in practice follow ARE-271, tested.
  5. Only practice attempts are affected, tested.
- **Data:** Penalty configs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Penalty model behavior (unit tests).
  - [ ] Penalty model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1213 Penalty display

- **Parent / sub-features:** Exam rules: Hint penalty.
- **What it does:** learners see the cost first.
- **Rules and edge cases:**
  1. The cost shows as text, tested.
  2. Opening a hint needs a deliberate action, tested.
  3. The mark shows before and after, tested.
  4. Digits follow the numeral setting, tested.
  5. The table form is available, tested.
- **Data:** Display rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Penalty display behavior (unit tests).
  - [ ] Penalty display display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1214 Penalty and review

- **Parent / sub-features:** Exam rules: Hint penalty.
- **What it does:** review shows hints used (ARE-744).
- **Rules and edge cases:**
  1. Hints used show per question, tested.
  2. Penalties show per question, tested.
  3. Labels follow ARE-765, tested.
  4. Official exams never show this, tested.
  5. Exports follow the same limits, tested.
- **Data:** Review rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Penalty and review behavior (unit tests).
  - [ ] Penalty and review display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1215 Penalty fairness

- **Parent / sub-features:** Exam rules: Hint penalty.
- **What it does:** teachers can turn the penalty off per learner group.
- **Rules and edge cases:**
  1. Choice is the teacher's, tested.
  2. The change is logged, tested.
  3. Accommodation needs are respected (ARE-452), tested.
  4. No reasons are shown, tested.
  5. The log is readable as a table, tested.
- **Data:** Group rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Penalty fairness behavior (unit tests).
  - [ ] Penalty fairness display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1216 Accessibility

- **Parent / sub-features:** Exam rules: Hint penalty.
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

### ARE-1217 Export and import

- **Parent / sub-features:** Exam rules: Hint penalty.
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
