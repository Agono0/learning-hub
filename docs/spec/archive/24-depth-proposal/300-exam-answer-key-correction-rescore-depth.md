# 24.300 Exam answer key correction rescore depth (detailed entries)

Header: repo checked at commit 160a661. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1908+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1908 Correction model

- **Parent / sub-features:** Exam rules: Key correction rescore.
- **What it does:** a fixed key can rescore affected answers.
- **Rules and edge cases:**
  1. Staff pick the question and new key, tested.
  2. Affected sittings are counted first, tested.
  3. Rescoring needs one confirmation, tested.
  4. Authoring follows ARE-056, tested.
  5. It versions with the exam (ARE-378), tested.
- **Data:** Correction rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Correction model behavior (unit tests).
  - [ ] Correction model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1909 Marks

- **Parent / sub-features:** Exam rules: Key correction rescore.
- **What it does:** rescoring follows the scoring rules.
- **Rules and edge cases:**
  1. Partial credit follows ARE-043, tested.
  2. Rounding follows ARE-1017, tested.
  3. Bands follow ARE-005, tested.
  4. Manual marks are never overwritten, tested.
  5. Changes are logged, tested.
- **Data:** Marks rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Marks behavior (unit tests).
  - [ ] Marks display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1910 Learners

- **Parent / sub-features:** Exam rules: Key correction rescore.
- **What it does:** learners are told plainly.
- **Rules and edge cases:**
  1. Correction notices follow the notice rules, tested.
  2. Release notices follow ARE-909, tested.
  3. Wording is plain, tested.
  4. No other learner appears, tested.
  5. Tests cover each, tested.
- **Data:** Learners rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Learners behavior (unit tests).
  - [ ] Learners display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1911 Second marking

- **Parent / sub-features:** Exam rules: Key correction rescore.
- **What it does:** marker work is respected.
- **Rules and edge cases:**
  1. Second marking follows ARE-363, tested.
  2. Anonymous mode applies (ARE-361), tested.
  3. Access is logged, tested.
  4. No cross-workspace use (ARE-585), tested.
  5. Tests cover each, tested.
- **Data:** Second rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Second marking behavior (unit tests).
  - [ ] Second marking display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1912 Accessibility

- **Parent / sub-features:** Exam rules: Key correction rescore.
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

### ARE-1913 Export and import

- **Parent / sub-features:** Exam rules: Key correction rescore.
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
