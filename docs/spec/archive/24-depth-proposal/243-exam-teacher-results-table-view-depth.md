# 24.243 Exam teacher results table view depth (detailed entries)

Header: repo checked at commit e70a565. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1566+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1566 Table content

- **Parent / sub-features:** Exam rules: Results table view.
- **What it does:** teachers see a table of marks for one exam.
- **Rules and edge cases:**
  1. Rows are learners, tested.
  2. Columns are questions and total, tested.
  3. Names show only in the teacher's view, tested.
  4. Versions are noted (ARE-378), tested.
  5. The table form is the default, tested.
- **Data:** Table fields.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Table content behavior (unit tests).
  - [ ] Table content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1567 Table sorting

- **Parent / sub-features:** Exam rules: Results table view.
- **What it does:** sorting is simple.
- **Rules and edge cases:**
  1. Sort by name, total or question, tested.
  2. Sort state is spoken, tested.
  3. No ranking labels, tested.
  4. Keyboard use is complete, tested.
  5. Digits follow the numeral setting, tested.
- **Data:** Sort state.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Table sorting behavior (unit tests).
  - [ ] Table sorting display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1568 Table release state

- **Parent / sub-features:** Exam rules: Results table view.
- **What it does:** the table shows what is released (ARE-909).
- **Rules and edge cases:**
  1. Released and held columns are marked in text, tested.
  2. Release is logged, tested.
  3. Undo is one action until release, tested.
  4. Rounding follows the exam rule (ARE-1017), tested.
  5. No learner sees the table, tested.
- **Data:** State rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Table release state behavior (unit tests).
  - [ ] Table release state display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1569 Table export

- **Parent / sub-features:** Exam rules: Results table view.
- **What it does:** exports follow the same view.
- **Rules and edge cases:**
  1. Export holds the visible columns, tested.
  2. The file names the exam and date, tested.
  3. Export is logged, tested.
  4. No cross-workspace data (ARE-585), tested.
  5. Large exports run in the background, tested.
- **Data:** Export jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Table export behavior (unit tests).
  - [ ] Table export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1570 Accessibility

- **Parent / sub-features:** Exam rules: Results table view.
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

### ARE-1571 Export and import

- **Parent / sub-features:** Exam rules: Results table view.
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
