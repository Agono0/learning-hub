# 24.319 Exam past paper library labeling depth (detailed entries)

Header: repo checked at commit 6a024e7. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2022+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2022 Label model

- **Parent / sub-features:** Exam rules: Past paper labeling.
- **What it does:** old papers kept for practice carry a clear label.
- **Rules and edge cases:**
  1. The label states they are past papers, tested.
  2. Practice labeling follows ARE-765, tested.
  3. Year and term are plain text, tested.
  4. The teacher writes the label, tested.
  5. It versions with the exam (ARE-378), tested.
- **Data:** Label rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Label model behavior (unit tests).
  - [ ] Label model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2023 Separation

- **Parent / sub-features:** Exam rules: Past paper labeling.
- **What it does:** past papers never count as results.
- **Rules and edge cases:**
  1. Practice wording follows ARE-096, tested.
  2. Attempt rules follow ARE-763, tested.
  3. No marks enter the gradebook, tested.
  4. Self-check follows ARE-764, tested.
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

### ARE-2024 Sharing

- **Parent / sub-features:** Exam rules: Past paper labeling.
- **What it does:** sharing is the teacher's choice.
- **Rules and edge cases:**
  1. Default is not shared, tested.
  2. Duplicates follow ARE-379, tested.
  3. No cross-workspace copy unless allowed (ARE-585), tested.
  4. Archiving follows ARE-474, tested.
  5. Tests cover each, tested.
- **Data:** Sharing rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Sharing behavior (unit tests).
  - [ ] Sharing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2025 Accessibility

- **Parent / sub-features:** Exam rules: Past paper labeling.
- **What it does:** papers keep their accessible forms.
- **Rules and edge cases:**
  1. Alternatives remain (ARE-326), tested.
  2. Print is available (ARE-246), tested.
  3. Keyboard use is complete (ARE-121), tested.
  4. Language tags remain (ARE-480), tested.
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

### ARE-2026 Accessibility

- **Parent / sub-features:** Exam rules: Past paper labeling.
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

### ARE-2027 Export and import

- **Parent / sub-features:** Exam rules: Past paper labeling.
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
