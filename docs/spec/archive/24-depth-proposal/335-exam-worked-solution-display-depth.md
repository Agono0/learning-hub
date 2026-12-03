# 24.335 Exam worked solution display depth (detailed entries)

Header: repo checked at commit 015a201. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2118+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2118 Display model

- **Parent / sub-features:** Exam rules: Worked solution display.
- **What it does:** review can show the teacher's worked solution.
- **Rules and edge cases:**
  1. Solutions are authored by the teacher, tested.
  2. They show only when released, tested.
  3. They show after the learner's answer, tested.
  4. They version with the exam (ARE-378), tested.
  5. Wording is plain, tested.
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

### ARE-2119 Release

- **Parent / sub-features:** Exam rules: Worked solution display.
- **What it does:** solutions follow release rules (ARE-909).
- **Rules and edge cases:**
  1. Section release works as set, tested.
  2. Review mode follows ARE-744, tested.
  3. Practice labeling follows ARE-765, tested.
  4. No other learner appears, tested.
  5. Tests cover each, tested.
- **Data:** Release rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Release behavior (unit tests).
  - [ ] Release display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2120 Math and diagrams

- **Parent / sub-features:** Exam rules: Worked solution display.
- **What it does:** steps have text forms (ARE-326).
- **Rules and edge cases:**
  1. Alternatives are required, tested.
  2. Language tags are set (ARE-480), tested.
  3. Digits follow the numeral setting, tested.
  4. Fonts follow the exam (ARE-068), tested.
  5. Tests cover each, tested.
- **Data:** Math rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Math and diagrams behavior (unit tests).
  - [ ] Math and diagrams display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2121 Print

- **Parent / sub-features:** Exam rules: Worked solution display.
- **What it does:** solutions print only when asked (ARE-246).
- **Rules and edge cases:**
  1. Regional layout applies (ARE-155), tested.
  2. A text form exists (ARE-527), tested.
  3. Prints are logged, tested.
  4. Reprints keep the version (ARE-525), tested.
  5. Tests cover each, tested.
- **Data:** Print rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Print behavior (unit tests).
  - [ ] Print display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2122 Accessibility

- **Parent / sub-features:** Exam rules: Worked solution display.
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

### ARE-2123 Export and import

- **Parent / sub-features:** Exam rules: Worked solution display.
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
