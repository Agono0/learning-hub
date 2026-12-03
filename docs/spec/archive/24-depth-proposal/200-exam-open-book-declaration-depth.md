# 24.200 Exam open-book declaration depth (detailed entries)

Header: repo checked at commit 344d1fc. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1308+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1308 Declaration model

- **Parent / sub-features:** Exam rules: Open-book declaration.
- **What it does:** an exam states whether notes and books are allowed.
- **Rules and edge cases:**
  1. Choices are closed, notes only or open, tested.
  2. The choice shows before the start, tested.
  3. It shows on the instructions page, tested.
  4. It versions with the exam (ARE-378), tested.
  5. The editor outline (ARE-419) shows it, tested.
- **Data:** Declaration configs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Declaration model behavior (unit tests).
  - [ ] Declaration model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1309 Declaration wording

- **Parent / sub-features:** Exam rules: Open-book declaration.
- **What it does:** wording is plain and stays a statement.
- **Rules and edge cases:**
  1. Text names what is allowed, tested.
  2. The wording says it is a rule, not a lock, tested.
  3. Integrity wording follows ARE-034, tested.
  4. Text localizes, tested.
  5. Direction follows the locale, tested.
- **Data:** Wording rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Declaration wording behavior (unit tests).
  - [ ] Declaration wording display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1310 Declaration per section

- **Parent / sub-features:** Exam rules: Open-book declaration.
- **What it does:** a section may differ.
- **Rules and edge cases:**
  1. The section choice overrides the exam choice, tested.
  2. It shows when the section opens, tested.
  3. Review shows it (ARE-744), tested.
  4. Conflicts are flagged in the editor, tested.
  5. Changes are logged, tested.
- **Data:** Override rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Declaration per section behavior (unit tests).
  - [ ] Declaration per section display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1311 Declaration in print

- **Parent / sub-features:** Exam rules: Open-book declaration.
- **What it does:** printed papers carry it (ARE-246).
- **Rules and edge cases:**
  1. It prints on the cover, tested.
  2. Layout follows the regional layout (ARE-155), tested.
  3. A text form exists (ARE-527), tested.
  4. Reprints keep the version (ARE-525), tested.
  5. Prints are logged, tested.
- **Data:** Print rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Declaration in print behavior (unit tests).
  - [ ] Declaration in print display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1312 Accessibility

- **Parent / sub-features:** Exam rules: Open-book declaration.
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

### ARE-1313 Export and import

- **Parent / sub-features:** Exam rules: Open-book declaration.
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
