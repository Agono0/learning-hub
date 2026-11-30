# 24.236 Exam paper candidate number depth (detailed entries)

Header: repo checked at commit e70a565. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1524+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1524 Number model

- **Parent / sub-features:** Exam rules: Candidate number.
- **What it does:** paper sittings can use a candidate number instead of a name.
- **Rules and edge cases:**
  1. Numbers are assigned per sitting, tested.
  2. They are unique within the sitting, tested.
  3. The teacher keeps the key to names, tested.
  4. Versions are noted (ARE-378), tested.
  5. Assignment is logged, tested.
- **Data:** Number rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Number model behavior (unit tests).
  - [ ] Number model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1525 Number and anonymity

- **Parent / sub-features:** Exam rules: Candidate number.
- **What it does:** marking can use numbers only (ARE-361).
- **Rules and edge cases:**
  1. Markers see numbers, not names, tested.
  2. Names show again at release, tested.
  3. Second marking uses the same view (ARE-363), tested.
  4. The rule shows in text, tested.
  5. Changes are logged, tested.
- **Data:** Anonymity rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Number and anonymity behavior (unit tests).
  - [ ] Number and anonymity display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1526 Number print

- **Parent / sub-features:** Exam rules: Candidate number.
- **What it does:** numbers print on the answer sheet (ARE-523).
- **Rules and edge cases:**
  1. Layout follows the regional layout (ARE-155), tested.
  2. Digits follow the numeral setting, tested.
  3. A text form exists (ARE-527), tested.
  4. Reprints keep the number (ARE-525), tested.
  5. Prints are logged, tested.
- **Data:** Print rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Number print behavior (unit tests).
  - [ ] Number print display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1527 Number lookup

- **Parent / sub-features:** Exam rules: Candidate number.
- **What it does:** teachers find a learner by number.
- **Rules and edge cases:**
  1. Lookup is staff only, tested.
  2. Substitutes use it within scope (ARE-846), tested.
  3. Lookups are logged, tested.
  4. No cross-workspace lookup (ARE-585), tested.
  5. The table form is the default, tested.
- **Data:** Lookup state.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Number lookup behavior (unit tests).
  - [ ] Number lookup display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1528 Accessibility

- **Parent / sub-features:** Exam rules: Candidate number.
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

### ARE-1529 Export and import

- **Parent / sub-features:** Exam rules: Candidate number.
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
