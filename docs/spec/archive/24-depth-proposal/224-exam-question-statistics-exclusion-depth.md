# 24.224 Exam question statistics exclusion depth (detailed entries)

Header: repo checked at commit f242682. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1452+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1452 Exclusion model

- **Parent / sub-features:** Exam rules: Statistics exclusion.
- **What it does:** a teacher can leave a flawed question out of statistics.
- **Rules and edge cases:**
  1. Exclusion never changes marks, tested.
  2. The note is the teacher's own, tested.
  3. It is shown wherever statistics show, tested.
  4. Versions are noted (ARE-378), tested.
  5. The editor outline (ARE-419) shows it, tested.
- **Data:** Exclusion rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Exclusion model behavior (unit tests).
  - [ ] Exclusion model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1453 Exclusion display

- **Parent / sub-features:** Exam rules: Statistics exclusion.
- **What it does:** views say a question is excluded.
- **Rules and edge cases:**
  1. A text mark shows it, tested.
  2. Totals say what they include, tested.
  3. Digits follow the numeral setting, tested.
  4. Exports carry the flag, tested.
  5. Text forms exist, tested.
- **Data:** Display rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Exclusion display behavior (unit tests).
  - [ ] Exclusion display display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1454 Exclusion and withdrawal

- **Parent / sub-features:** Exam rules: Statistics exclusion.
- **What it does:** exclusion and withdrawal are separate.
- **Rules and edge cases:**
  1. Withdrawal changes marks, exclusion does not, tested.
  2. Both are logged separately, tested.
  3. Wording is plain, tested.
  4. Undo is one action, tested.
  5. Tests cover each, tested.
- **Data:** Rule rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Exclusion and withdrawal behavior (unit tests).
  - [ ] Exclusion and withdrawal display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1455 Exclusion audit

- **Parent / sub-features:** Exam rules: Statistics exclusion.
- **What it does:** exclusions are logged.
- **Rules and edge cases:**
  1. Who and when, tested.
  2. The log is readable as a table, tested.
  3. No cross-workspace effect (ARE-585), tested.
  4. Duplicates keep the flag only if chosen (ARE-379), tested.
  5. Archiving keeps the log (ARE-474), tested.
- **Data:** Audit rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Exclusion audit behavior (unit tests).
  - [ ] Exclusion audit display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1456 Accessibility

- **Parent / sub-features:** Exam rules: Statistics exclusion.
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

### ARE-1457 Export and import

- **Parent / sub-features:** Exam rules: Statistics exclusion.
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
