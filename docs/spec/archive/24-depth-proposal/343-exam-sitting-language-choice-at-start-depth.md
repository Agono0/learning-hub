# 24.343 Exam sitting language choice at start depth (detailed entries)

Header: repo checked at commit 015a201. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2166+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2166 Choice model

- **Parent / sub-features:** Exam rules: Language choice at start.
- **What it does:** bilingual exams let a learner pick the display language at the start.
- **Rules and edge cases:**
  1. Choices are the exam's languages, tested.
  2. The choice is saved for the sitting, tested.
  3. Changing later follows the teacher's rule, tested.
  4. Bilingual display follows ARE-481, tested.
  5. It versions with the exam (ARE-378), tested.
- **Data:** Choice rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Choice model behavior (unit tests).
  - [ ] Choice model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2167 Content

- **Parent / sub-features:** Exam rules: Language choice at start.
- **What it does:** questions keep their language tags (ARE-480).
- **Rules and edge cases:**
  1. Marks never depend on the choice, tested.
  2. Answer language rules stay as set, tested.
  3. Direction follows the language, tested.
  4. Fonts follow the exam (ARE-068), tested.
  5. Tests cover each, tested.
- **Data:** Content rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Content behavior (unit tests).
  - [ ] Content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2168 Print

- **Parent / sub-features:** Exam rules: Language choice at start.
- **What it does:** paper sittings use the printed version (ARE-246).
- **Rules and edge cases:**
  1. Regional layout applies (ARE-155), tested.
  2. A text form exists (ARE-527), tested.
  3. Versions are labelled (ARE-525), tested.
  4. Prints are logged, tested.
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

### ARE-2169 Accessibility

- **Parent / sub-features:** Exam rules: Language choice at start.
- **What it does:** the choice works with every input method.
- **Rules and edge cases:**
  1. Screen readers hear language names in their script, tested.
  2. Keyboard use is complete (ARE-121), tested.
  3. Large text works, tested.
  4. Contrast is kept, tested.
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

### ARE-2170 Accessibility

- **Parent / sub-features:** Exam rules: Language choice at start.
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

### ARE-2171 Export and import

- **Parent / sub-features:** Exam rules: Language choice at start.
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
