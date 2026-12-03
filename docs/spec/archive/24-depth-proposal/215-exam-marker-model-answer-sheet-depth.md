# 24.215 Exam marker model answer sheet depth (detailed entries)

Header: repo checked at commit 65d4bb8. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1398+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1398 Sheet content

- **Parent / sub-features:** Exam rules: Model answer sheet.
- **What it does:** markers get a sheet with accepted answers and mark values.
- **Rules and edge cases:**
  1. Content comes from the exam key, tested.
  2. Mark values show per question, tested.
  3. The sheet is staff only, tested.
  4. Versions are noted (ARE-378), tested.
  5. Rounding follows the exam rule (ARE-1017), tested.
- **Data:** Sheet fields.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Sheet content behavior (unit tests).
  - [ ] Sheet content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1399 Sheet print

- **Parent / sub-features:** Exam rules: Model answer sheet.
- **What it does:** the sheet prints for paper marking (ARE-246).
- **Rules and edge cases:**
  1. Regional layout applies (ARE-155), tested.
  2. A text form exists (ARE-527), tested.
  3. Prints show the version (ARE-525), tested.
  4. Prints are logged, tested.
  5. Prints hold no learner data, tested.
- **Data:** Print jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Sheet print behavior (unit tests).
  - [ ] Sheet print display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1400 Sheet access

- **Parent / sub-features:** Exam rules: Model answer sheet.
- **What it does:** only staff with the exam can open it.
- **Rules and edge cases:**
  1. Substitutes see it within scope (ARE-846), tested.
  2. Learners never see it, tested.
  3. Access is logged, tested.
  4. No cross-workspace access (ARE-585), tested.
  5. Duplicates keep the sheet (ARE-379), tested.
- **Data:** Access rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Sheet access behavior (unit tests).
  - [ ] Sheet access display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1401 Sheet corrections

- **Parent / sub-features:** Exam rules: Model answer sheet.
- **What it does:** the teacher can add accepted wordings.
- **Rules and edge cases:**
  1. Additions create a new version, tested.
  2. Past marks are not changed silently, tested.
  3. Affected answers are listed, tested.
  4. Changes are logged, tested.
  5. Regrades follow the regrade rules, tested.
- **Data:** Change rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Sheet corrections behavior (unit tests).
  - [ ] Sheet corrections display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1402 Accessibility

- **Parent / sub-features:** Exam rules: Model answer sheet.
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

### ARE-1403 Export and import

- **Parent / sub-features:** Exam rules: Model answer sheet.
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
