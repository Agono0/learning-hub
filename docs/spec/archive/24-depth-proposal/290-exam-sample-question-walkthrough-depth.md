# 24.290 Exam sample question walkthrough depth (detailed entries)

Header: repo checked at commit e792099. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1848+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1848 Walkthrough model

- **Parent / sub-features:** Exam rules: Sample walkthrough.
- **What it does:** learners can try a sample question before the sitting.
- **Rules and edge cases:**
  1. The sample is clearly labelled, tested.
  2. Samples are not graded (ARE-765), tested.
  3. Samples use the same controls, tested.
  4. The teacher writes the sample, tested.
  5. It versions with the exam (ARE-378), tested.
- **Data:** Walkthrough rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Walkthrough model behavior (unit tests).
  - [ ] Walkthrough model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1849 Separation

- **Parent / sub-features:** Exam rules: Sample walkthrough.
- **What it does:** practice stays apart from the real exam.
- **Rules and edge cases:**
  1. Wording follows ARE-096, tested.
  2. Attempt rules follow ARE-763, tested.
  3. No sample data enters results, tested.
  4. The sample can be reset, tested.
  5. Tests cover each, tested.
- **Data:** Separation rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Separation behavior (unit tests).
  - [ ] Separation display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1850 Controls

- **Parent / sub-features:** Exam rules: Sample walkthrough.
- **What it does:** the sample teaches the controls.
- **Rules and edge cases:**
  1. Navigation rules are shown (ARE-025), tested.
  2. Saving is shown (ARE-023), tested.
  3. Flagging is shown, tested.
  4. Keyboard use is covered (ARE-121), tested.
  5. Screen readers hear each step, tested.
- **Data:** Controls rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Controls behavior (unit tests).
  - [ ] Controls display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1851 Accommodations

- **Parent / sub-features:** Exam rules: Sample walkthrough.
- **What it does:** the sample shows accommodations.
- **Rules and edge cases:**
  1. Preview with accommodations is available (ARE-1081), tested.
  2. Extra time is shown as a rule (ARE-320), tested.
  3. The sample never exposes the accommodation to others, tested.
  4. Large text works, tested.
  5. Tests cover each, tested.
- **Data:** Accommodations rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Accommodations behavior (unit tests).
  - [ ] Accommodations display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1852 Accessibility

- **Parent / sub-features:** Exam rules: Sample walkthrough.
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

### ARE-1853 Export and import

- **Parent / sub-features:** Exam rules: Sample walkthrough.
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
