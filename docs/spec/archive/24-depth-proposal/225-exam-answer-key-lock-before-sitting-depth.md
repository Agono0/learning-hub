# 24.225 Exam answer key lock before sitting depth (detailed entries)

Header: repo checked at commit f242682. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1458+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1458 Lock model

- **Parent / sub-features:** Exam rules: Answer key lock.
- **What it does:** the key locks when a sitting opens.
- **Rules and edge cases:**
  1. Locking is automatic, tested.
  2. Edits then create a new version (ARE-378), tested.
  3. The lock shows in text, tested.
  4. Staff see why edits are limited, tested.
  5. Learners never see the key, tested.
- **Data:** Lock rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Lock model behavior (unit tests).
  - [ ] Lock model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1459 Lock exceptions

- **Parent / sub-features:** Exam rules: Answer key lock.
- **What it does:** typos can be fixed through a version.
- **Rules and edge cases:**
  1. The change is listed, tested.
  2. Affected answers are listed, tested.
  3. Past marks are not changed silently, tested.
  4. Changes are logged, tested.
  5. Regrades follow the regrade rules, tested.
- **Data:** Exception rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Lock exceptions behavior (unit tests).
  - [ ] Lock exceptions display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1460 Lock and duplication

- **Parent / sub-features:** Exam rules: Answer key lock.
- **What it does:** copies start unlocked (ARE-379).
- **Rules and edge cases:**
  1. The copy has a new key version, tested.
  2. No cross-workspace copy unless allowed (ARE-585), tested.
  3. The copy report lists the lock state, tested.
  4. Undo is one action, tested.
  5. Archived exams stay locked (ARE-474), tested.
- **Data:** Copy records.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Lock and duplication behavior (unit tests).
  - [ ] Lock and duplication display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1461 Lock honesty

- **Parent / sub-features:** Exam rules: Answer key lock.
- **What it does:** the lock is a product rule, not proof.
- **Rules and edge cases:**
  1. Wording says so, tested.
  2. No claim of security beyond access rules, tested.
  3. Integrity wording follows ARE-034, tested.
  4. Text is plain, tested.
  5. The statement shows in staff help, tested.
- **Data:** Wording rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Lock honesty behavior (unit tests).
  - [ ] Lock honesty display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1462 Accessibility

- **Parent / sub-features:** Exam rules: Answer key lock.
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

### ARE-1463 Export and import

- **Parent / sub-features:** Exam rules: Answer key lock.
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
