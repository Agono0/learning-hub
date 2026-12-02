# 24.312 Exam question jump grid depth (detailed entries)

Header: repo checked at commit 815de96. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1980+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1980 Grid model

- **Parent / sub-features:** Exam rules: Question jump grid.
- **What it does:** a grid shows all questions with their state.
- **Rules and edge cases:**
  1. States are unanswered, answered and flagged (ARE-025), tested.
  2. Each cell jumps to the question, tested.
  3. Locked cells are marked, tested.
  4. Numbers follow the numbering style, tested.
  5. It versions with the exam (ARE-378), tested.
- **Data:** Grid rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Grid model behavior (unit tests).
  - [ ] Grid model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1981 Layout

- **Parent / sub-features:** Exam rules: Question jump grid.
- **What it does:** the grid fits the screen.
- **Rules and edge cases:**
  1. It wraps on small screens, tested.
  2. It can be closed, tested.
  3. It opens without pausing time (ARE-026), tested.
  4. Large text works, tested.
  5. Direction follows the locale, tested.
- **Data:** Layout rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Layout behavior (unit tests).
  - [ ] Layout display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1982 Policy

- **Parent / sub-features:** Exam rules: Question jump grid.
- **What it does:** the grid follows the skipping policy.
- **Rules and edge cases:**
  1. Forward only hides back jumps, tested.
  2. Section lock limits the grid, tested.
  3. Blocked jumps give a plain notice, tested.
  4. Answers save as usual (ARE-023), tested.
  5. Tests cover each, tested.
- **Data:** Policy rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Policy behavior (unit tests).
  - [ ] Policy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1983 Accessibility

- **Parent / sub-features:** Exam rules: Question jump grid.
- **What it does:** state is not shown by color alone.
- **Rules and edge cases:**
  1. Each cell has a text state, tested.
  2. Screen readers hear number and state, tested.
  3. Keyboard use is complete (ARE-121), tested.
  4. Digits follow the numeral setting, tested.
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

### ARE-1984 Accessibility

- **Parent / sub-features:** Exam rules: Question jump grid.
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

### ARE-1985 Export and import

- **Parent / sub-features:** Exam rules: Question jump grid.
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
