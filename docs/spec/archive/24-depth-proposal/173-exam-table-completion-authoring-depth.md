# 24.173 Exam question table completion authoring depth (detailed entries)

Header: repo checked at commit 0eb883f. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1146+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1146 Table completion model

- **Parent / sub-features:** Exam rules: Table completion.
- **What it does:** the learner fills blank cells in a table.
- **Rules and edge cases:**
  1. Tables up to eight rows and six columns, tested.
  2. One to twelve blank cells with accepted answers, tested.
  3. The model versions with the question (ARE-378), tested.
  4. The editor outline (ARE-419) shows the blank count, tested.
  5. The table renders in reading order, RTL-aware, tested.
- **Data:** Table configs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Table completion model behavior (unit tests).
  - [ ] Table completion model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1147 Table editor

- **Parent / sub-features:** Exam rules: Table completion.
- **What it does:** the author builds tables quickly.
- **Rules and edge cases:**
  1. Paste from a spreadsheet fills cells, tested.
  2. Header cells are marked, tested.
  3. Keyboard editing is complete, tested.
  4. Merged cells are not allowed in this entry, tested.
  5. The editor previews the learner view, tested.
- **Data:** Draft cells.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Table editor behavior (unit tests).
  - [ ] Table editor display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1148 Table completion scoring

- **Parent / sub-features:** Exam rules: Table completion.
- **What it does:** credit is per blank cell.
- **Rules and edge cases:**
  1. Equal credit per cell by default, tested.
  2. All-or-nothing is optional, tested.
  3. Matching options follow the short-answer rules, tested.
  4. The rule shows before the attempt, tested.
  5. Review (ARE-744) shows each cell, tested.
- **Data:** Scoring config.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Table completion scoring behavior (unit tests).
  - [ ] Table completion scoring display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1149 Table completion accessibility

- **Parent / sub-features:** Exam rules: Table completion.
- **What it does:** tables work by keyboard and screen reader.
- **Rules and edge cases:**
  1. Real table markup with headers, tested.
  2. Arrow keys move between cells, tested.
  3. Screen readers hear row and column names, tested.
  4. Time extensions apply as in other types, tested.
  5. Large text works, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Table completion accessibility behavior (unit tests).
  - [ ] Table completion accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1150 Table completion in Arabic layout

- **Parent / sub-features:** Exam rules: Table completion.
- **What it does:** column order follows the reading direction.
- **Rules and edge cases:**
  1. First column sits on the reading-start side, tested.
  2. Numbers keep their order, tested.
  3. Digits in either set are read, tested.
  4. Tests cover both locales, tested.
  5. Long cells wrap, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Table completion in Arabic layout behavior (unit tests).
  - [ ] Table completion in Arabic layout display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1151 Table completion import and export

- **Parent / sub-features:** Exam rules: Table completion.
- **What it does:** table questions travel through import and export.
- **Rules and edge cases:**
  1. Tables export as a plain grid with blank marks, tested.
  2. Import checks sizes and blanks, tested.
  3. Bad rows are listed, not dropped, tested.
  4. Round trip keeps order, tested.
  5. Exports hold no learner data, tested.
- **Data:** Format entries.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Table completion import and export behavior (unit tests).
  - [ ] Table completion import and export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
