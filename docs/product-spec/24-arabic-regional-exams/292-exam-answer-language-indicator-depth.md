# 24.292 Exam answer language indicator depth (detailed entries)

Header: repo checked at commit e792099. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1860+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1860 Indicator model

- **Parent / sub-features:** Exam rules: Answer language indicator.
- **What it does:** a small label shows the expected answer language.
- **Rules and edge cases:**
  1. Language comes from the question tag (ARE-480), tested.
  2. The label is plain text, tested.
  3. It shows beside the field, tested.
  4. It versions with the exam (ARE-378), tested.
  5. It is never graded, tested.
- **Data:** Indicator rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Indicator model behavior (unit tests).
  - [ ] Indicator model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1861 Keyboard

- **Parent / sub-features:** Exam rules: Answer language indicator.
- **What it does:** the label helps with keyboard layout.
- **Rules and edge cases:**
  1. Layout hints follow ARE-061, tested.
  2. On-screen keyboard follows ARE-062, tested.
  3. No layout is changed silently, tested.
  4. Direction follows the locale, tested.
  5. Tests cover each, tested.
- **Data:** Keyboard rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Keyboard behavior (unit tests).
  - [ ] Keyboard display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1862 Mixed answers

- **Parent / sub-features:** Exam rules: Answer language indicator.
- **What it does:** mixed language answers are allowed when stated.
- **Rules and edge cases:**
  1. The rule is plain text, tested.
  2. Direction follows the typed text, tested.
  3. Length display stays correct (ARE-395), tested.
  4. Review keeps the text (ARE-744), tested.
  5. Tests cover each, tested.
- **Data:** Mixed rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Mixed answers behavior (unit tests).
  - [ ] Mixed answers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1863 Accessibility

- **Parent / sub-features:** Exam rules: Answer language indicator.
- **What it does:** the label has a text form.
- **Rules and edge cases:**
  1. Screen readers hear it first, tested.
  2. Large text works, tested.
  3. Contrast is kept, tested.
  4. Keyboard use is complete (ARE-121), tested.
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

### ARE-1864 Accessibility

- **Parent / sub-features:** Exam rules: Answer language indicator.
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

### ARE-1865 Export and import

- **Parent / sub-features:** Exam rules: Answer language indicator.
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
