# 24.219 Exam bonus marks depth (detailed entries)

Header: repo checked at commit f242682. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1422+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1422 Bonus model

- **Parent / sub-features:** Exam rules: Bonus marks.
- **What it does:** a question or section can carry optional bonus marks.
- **Rules and edge cases:**
  1. Bonus is separate from the base total, tested.
  2. It is marked as bonus in the editor, tested.
  3. Versions are noted (ARE-378), tested.
  4. Totals show base and bonus, tested.
  5. The cap is set by the teacher, tested.
- **Data:** Bonus configs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Bonus model behavior (unit tests).
  - [ ] Bonus model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1423 Bonus display

- **Parent / sub-features:** Exam rules: Bonus marks.
- **What it does:** learners see base and bonus apart.
- **Rules and edge cases:**
  1. Wording is plain, tested.
  2. Digits follow the numeral setting, tested.
  3. Pass rules use the base total unless the teacher says otherwise (ARE-005), tested.
  4. Text forms exist, tested.
  5. Direction follows the locale, tested.
- **Data:** Display rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Bonus display behavior (unit tests).
  - [ ] Bonus display display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1424 Bonus and rounding

- **Parent / sub-features:** Exam rules: Bonus marks.
- **What it does:** rounding applies to the final total.
- **Rules and edge cases:**
  1. The rule is the exam rule (ARE-1017), tested.
  2. Raw values stay available, tested.
  3. Exports state the rule, tested.
  4. Changes are logged, tested.
  5. Tests cover each, tested.
- **Data:** Rounding rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Bonus and rounding behavior (unit tests).
  - [ ] Bonus and rounding display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1425 Bonus in review

- **Parent / sub-features:** Exam rules: Bonus marks.
- **What it does:** review shows the bonus (ARE-744).
- **Rules and edge cases:**
  1. Bonus items are labelled, tested.
  2. Statistics show base and bonus apart, tested.
  3. No ranking, tested.
  4. Exports follow the same limits, tested.
  5. The table form is available, tested.
- **Data:** Review rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Bonus in review behavior (unit tests).
  - [ ] Bonus in review display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1426 Accessibility

- **Parent / sub-features:** Exam rules: Bonus marks.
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

### ARE-1427 Export and import

- **Parent / sub-features:** Exam rules: Bonus marks.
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
