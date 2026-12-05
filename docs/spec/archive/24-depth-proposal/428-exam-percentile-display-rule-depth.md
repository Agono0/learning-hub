# 24.428 Exam percentile display rule depth (detailed entries)

Header: repo checked at commit 23bbae5. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2730+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2730 Display model

- **Parent / sub-features:** Exam rules: Percentile display rule.
- **What it does:** teachers choose whether learners see a percentile.
- **Rules and edge cases:**
  1. The text is the teacher's plus defaults, tested.
  2. Wording is plain, tested.
  3. Scale display follows ARE-1015, tested.
  4. Regional layout applies (ARE-155), tested.
  5. It versions with the exam (ARE-378), tested.
- **Data:** Display rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Display model behavior (unit tests).
  - [ ] Display model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2731 Honesty

- **Parent / sub-features:** Exam rules: Percentile display rule.
- **What it does:** a percentile is shown only with enough results.
- **Rules and edge cases:**
  1. A minimum group size applies, tested.
  2. No cross-workspace use (ARE-585), tested.
  3. The group is named in plain words, tested.
  4. Notes are plain text, tested.
  5. Tests cover each, tested.
- **Data:** Honesty rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Honesty behavior (unit tests).
  - [ ] Honesty display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2732 Privacy

- **Parent / sub-features:** Exam rules: Percentile display rule.
- **What it does:** no other learner is identifiable.
- **Rules and edge cases:**
  1. No names, tested.
  2. No small groups, tested.
  3. Staff only previews, tested.
  4. Access is logged, tested.
  5. Tests cover each, tested.
- **Data:** Privacy rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Privacy behavior (unit tests).
  - [ ] Privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2733 Accessibility

- **Parent / sub-features:** Exam rules: Percentile display rule.
- **What it does:** the feature works with every input method.
- **Rules and edge cases:**
  1. Keyboard use is complete (ARE-121), tested.
  2. Screen readers hear it in order, tested.
  3. Large text works, tested.
  4. Direction follows the locale, tested.
  5. Tests cover each, tested.
- **Data:** Accessibility rows.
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

### ARE-2734 Accessibility

- **Parent / sub-features:** Exam rules: Percentile display rule.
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

### ARE-2735 Export and import

- **Parent / sub-features:** Exam rules: Percentile display rule.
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
