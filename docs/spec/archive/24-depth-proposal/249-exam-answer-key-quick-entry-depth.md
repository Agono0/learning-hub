# 24.249 Exam answer key quick entry depth (detailed entries)

Header: repo checked at commit 3dd521d. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1602+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1602 Entry model

- **Parent / sub-features:** Exam rules: Key quick entry.
- **What it does:** teachers type a whole key for choice questions in one line.
- **Rules and edge cases:**
  1. Entry is a list of option labels in order, tested.
  2. Labels follow the label style, tested.
  3. Digits in either set are read, tested.
  4. The line is checked against the question count, tested.
  5. Errors name the question, tested.
- **Data:** Entry rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Entry model behavior (unit tests).
  - [ ] Entry model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1603 Entry checks

- **Parent / sub-features:** Exam rules: Key quick entry.
- **What it does:** mistakes are caught early.
- **Rules and edge cases:**
  1. Unknown labels are listed, tested.
  2. Missing questions are listed, tested.
  3. Nothing is saved until confirmed, tested.
  4. A preview shows the key, tested.
  5. Undo is one action, tested.
- **Data:** Check rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Entry checks behavior (unit tests).
  - [ ] Entry checks display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1604 Entry and versions

- **Parent / sub-features:** Exam rules: Key quick entry.
- **What it does:** a new key makes a new version (ARE-378).
- **Rules and edge cases:**
  1. Affected attempts are listed, tested.
  2. Marks do not change silently, tested.
  3. Regrades follow the regrade rules, tested.
  4. Changes are logged, tested.
  5. The log is readable as a table, tested.
- **Data:** Version rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Entry and versions behavior (unit tests).
  - [ ] Entry and versions display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1605 Entry accessibility

- **Parent / sub-features:** Exam rules: Key quick entry.
- **What it does:** entry works with every input method.
- **Rules and edge cases:**
  1. Labelled field, tested.
  2. Keyboard use is complete, tested.
  3. Screen readers hear the preview, tested.
  4. Large text works, tested.
  5. Direction follows the locale, tested.
- **Data:** Access rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Entry accessibility behavior (unit tests).
  - [ ] Entry accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1606 Accessibility

- **Parent / sub-features:** Exam rules: Key quick entry.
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

### ARE-1607 Export and import

- **Parent / sub-features:** Exam rules: Key quick entry.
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
