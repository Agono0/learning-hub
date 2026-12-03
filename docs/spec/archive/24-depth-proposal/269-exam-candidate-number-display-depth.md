# 24.269 Exam candidate number display depth (detailed entries)

Header: repo checked at commit 771e095. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1722+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1722 Number model

- **Parent / sub-features:** Exam rules: Candidate number.
- **What it does:** a sitting can carry a candidate number set by the teacher.
- **Rules and edge cases:**
  1. The number is an exam-local label, tested.
  2. It is not the account id, tested.
  3. It shows on print and screen headers, tested.
  4. It is staff-assigned, tested.
  5. Changes are logged, tested.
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

### ARE-1723 Anonymous marking

- **Parent / sub-features:** Exam rules: Candidate number.
- **What it does:** markers see numbers, not names (ARE-361).
- **Rules and edge cases:**
  1. Names return at release, tested.
  2. The mapping is staff only, tested.
  3. Substitutes see it within scope (ARE-846), tested.
  4. Access is logged, tested.
  5. No cross-workspace use (ARE-585), tested.
- **Data:** Anonymity rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Anonymous marking behavior (unit tests).
  - [ ] Anonymous marking display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1724 Print

- **Parent / sub-features:** Exam rules: Candidate number.
- **What it does:** numbers print on the answer sheet (ARE-523).
- **Rules and edge cases:**
  1. Regional layout applies (ARE-155), tested.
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
  - [ ] Print behavior (unit tests).
  - [ ] Print display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1725 Import

- **Parent / sub-features:** Exam rules: Candidate number.
- **What it does:** teachers can import numbers.
- **Rules and edge cases:**
  1. Import checks duplicates, tested.
  2. Bad rows are listed, not dropped, tested.
  3. The file names the exam, tested.
  4. Large files run in the background, tested.
  5. Import is logged, tested.
- **Data:** Import jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Import behavior (unit tests).
  - [ ] Import display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1726 Accessibility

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

### ARE-1727 Export and import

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
