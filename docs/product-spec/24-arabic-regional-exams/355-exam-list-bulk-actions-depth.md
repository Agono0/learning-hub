# 24.355 Exam list bulk actions depth (detailed entries)

Header: repo checked at commit 3317f96. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2238+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2238 Action model

- **Parent / sub-features:** Exam rules: Exam list bulk actions.
- **What it does:** staff can act on several exams at once.
- **Rules and edge cases:**
  1. Actions are archive, duplicate and move, tested.
  2. Selection shows a count, tested.
  3. Each action asks once, tested.
  4. Failures are listed per exam, tested.
  5. Actions are logged, tested.
- **Data:** Action rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Action model behavior (unit tests).
  - [ ] Action model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2239 Rules

- **Parent / sub-features:** Exam rules: Exam list bulk actions.
- **What it does:** each exam keeps its own rules.
- **Rules and edge cases:**
  1. Archiving follows ARE-474, tested.
  2. Duplicates follow ARE-379, tested.
  3. Exams in a sitting cannot be archived, tested.
  4. The tool says why, tested.
  5. Tests cover each, tested.
- **Data:** Rules rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Rules behavior (unit tests).
  - [ ] Rules display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2240 Undo

- **Parent / sub-features:** Exam rules: Exam list bulk actions.
- **What it does:** mistakes are easy to fix.
- **Rules and edge cases:**
  1. Archive can be undone, tested.
  2. Duplicates can be deleted, tested.
  3. Undo is logged, tested.
  4. No data is lost silently, tested.
  5. Tests cover each, tested.
- **Data:** Undo rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Undo behavior (unit tests).
  - [ ] Undo display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2241 Accessibility

- **Parent / sub-features:** Exam rules: Exam list bulk actions.
- **What it does:** bulk actions work with every input method.
- **Rules and edge cases:**
  1. Select all has a keyboard route, tested.
  2. Screen readers hear the count, tested.
  3. Large text works, tested.
  4. Direction follows the locale, tested.
  5. Tests cover each, tested.
- **Data:** Accessibility rows.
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

### ARE-2242 Accessibility

- **Parent / sub-features:** Exam rules: Exam list bulk actions.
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

### ARE-2243 Export and import

- **Parent / sub-features:** Exam rules: Exam list bulk actions.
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
