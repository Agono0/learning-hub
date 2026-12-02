# 24.134 Exam question true-or-false authoring depth (detailed entries)

Header: repo checked at commit 2c2b9bc. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-912+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-912 True-or-false model

- **Parent / sub-features:** Exam rules: True or false.
- **What it does:** a statement with one correct value, versioned with the question.
- **Rules and edge cases:**
  1. One statement and a true or false key, tested.
  2. The model versions with the question (ARE-378), tested.
  3. The editor outline (ARE-419) shows the key, tested.
  4. Statements render in reading order, RTL-aware, tested.
  5. Negated statements get an author warning, tested.
- **Data:** Statement and key.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] True-or-false model behavior (unit tests).
  - [ ] True-or-false model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-913 True-or-false justification option

- **Parent / sub-features:** Exam rules: True or false.
- **What it does:** the author can ask for a short reason.
- **Rules and edge cases:**
  1. Off by default, tested.
  2. Reasons are graded by hand or not graded, by the author, tested.
  3. Reason length has a cap, tested.
  4. Review (ARE-744) shows the reason, tested.
  5. Reasons never auto-grade, tested.
- **Data:** Reason config.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] True-or-false justification option behavior (unit tests).
  - [ ] True-or-false justification option display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-914 True-or-false scoring

- **Parent / sub-features:** Exam rules: True or false.
- **What it does:** scoring is one mark with optional negative marking.
- **Rules and edge cases:**
  1. Negative marking is off by default, tested.
  2. If on, the penalty shows before the attempt, tested.
  3. Blank answers never score negative, tested.
  4. The score line explains the rule, tested.
  5. Rules are fixed per version, tested.
- **Data:** Scoring config.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] True-or-false scoring behavior (unit tests).
  - [ ] True-or-false scoring display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-915 True-or-false bank use

- **Parent / sub-features:** Exam rules: True or false.
- **What it does:** statements can be reused across exams.
- **Rules and edge cases:**
  1. Reuse copies the statement, tested.
  2. Duplication follows ARE-379 rules, tested.
  3. Edits create a new version, tested.
  4. Reuse reports list affected exams, tested.
  5. No cross-workspace reuse by default (ARE-585), tested.
- **Data:** Reuse links.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] True-or-false bank use behavior (unit tests).
  - [ ] True-or-false bank use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-916 True-or-false accessibility

- **Parent / sub-features:** Exam rules: True or false.
- **What it does:** the answer controls work by keyboard and screen reader.
- **Rules and edge cases:**
  1. Two clearly named choices, tested.
  2. Choice state is spoken, tested.
  3. Large touch targets, tested.
  4. Time extensions apply as in other types, tested.
  5. Answer is never hinted by layout, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] True-or-false accessibility behavior (unit tests).
  - [ ] True-or-false accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-917 True-or-false import and export

- **Parent / sub-features:** Exam rules: True or false.
- **What it does:** statements travel through import and export.
- **Rules and edge cases:**
  1. Statements export with the key, tested.
  2. Import checks the key value, tested.
  3. Bad rows are listed, not dropped, tested.
  4. Round trip keeps order, tested.
  5. Exports hold no learner data, tested.
- **Data:** Format entries.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] True-or-false import and export behavior (unit tests).
  - [ ] True-or-false import and export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
