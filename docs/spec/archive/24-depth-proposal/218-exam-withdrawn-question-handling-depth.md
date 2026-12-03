# 24.218 Exam withdrawn question handling depth (detailed entries)

Header: repo checked at commit f242682. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1416+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1416 Withdrawal model

- **Parent / sub-features:** Exam rules: Withdrawn question.
- **What it does:** a teacher can withdraw a question after the sitting.
- **Rules and edge cases:**
  1. Withdrawal is a deliberate action, tested.
  2. The reason is the teacher's own note, tested.
  3. It creates a new version (ARE-378), tested.
  4. The editor outline (ARE-419) shows it, tested.
  5. Withdrawn questions keep their text, tested.
- **Data:** Withdrawal rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Withdrawal model behavior (unit tests).
  - [ ] Withdrawal model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1417 Mark treatment

- **Parent / sub-features:** Exam rules: Withdrawn question.
- **What it does:** the teacher picks how marks are treated.
- **Rules and edge cases:**
  1. Choices are remove from the total or give full marks, tested.
  2. The rule shows before saving, tested.
  3. Totals are recomputed with the exam rounding (ARE-1017), tested.
  4. Affected learners are listed, tested.
  5. Nothing changes silently, tested.
- **Data:** Treatment rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Mark treatment behavior (unit tests).
  - [ ] Mark treatment display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1418 Learner view

- **Parent / sub-features:** Exam rules: Withdrawn question.
- **What it does:** learners see what changed.
- **Rules and edge cases:**
  1. Review shows the withdrawn mark (ARE-744), tested.
  2. Wording is plain, tested.
  3. Notices follow the release rules (ARE-909), tested.
  4. No other learner appears, tested.
  5. Text forms exist, tested.
- **Data:** Display rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Learner view behavior (unit tests).
  - [ ] Learner view display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1419 Withdrawal audit

- **Parent / sub-features:** Exam rules: Withdrawn question.
- **What it does:** every change is logged.
- **Rules and edge cases:**
  1. Who and when are recorded, tested.
  2. The log is readable as a table, tested.
  3. Undo is one action until release, tested.
  4. Exports state the change, tested.
  5. No cross-workspace effect (ARE-585), tested.
- **Data:** Audit rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Withdrawal audit behavior (unit tests).
  - [ ] Withdrawal audit display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1420 Accessibility

- **Parent / sub-features:** Exam rules: Withdrawn question.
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

### ARE-1421 Export and import

- **Parent / sub-features:** Exam rules: Withdrawn question.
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
