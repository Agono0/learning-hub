# 24.208 Exam workspace exam list filters depth (detailed entries)

Header: repo checked at commit 344d1fc. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1356+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1356 Filter model

- **Parent / sub-features:** Exam rules: Exam list filters.
- **What it does:** teachers filter the exam list.
- **Rules and edge cases:**
  1. Filters are state, date range and tag, tested.
  2. Tags are the teacher's own, tested.
  3. Filters persist per device, tested.
  4. Clear is one action, tested.
  5. Empty results say so, tested.
- **Data:** Filter state.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Filter model behavior (unit tests).
  - [ ] Filter model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1357 Filter by state

- **Parent / sub-features:** Exam rules: Exam list filters.
- **What it does:** states are plain words.
- **Rules and edge cases:**
  1. Draft, scheduled, open, closed and archived (ARE-474), tested.
  2. Words localize, tested.
  3. Counts are text, tested.
  4. Digits follow the numeral setting, tested.
  5. Keyboard use is complete, tested.
- **Data:** State words.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Filter by state behavior (unit tests).
  - [ ] Filter by state display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1358 Filter saved views

- **Parent / sub-features:** Exam rules: Exam list filters.
- **What it does:** a filter can be saved as a view.
- **Rules and edge cases:**
  1. Views are per teacher, tested.
  2. Names are plain text, tested.
  3. Delete is one action, tested.
  4. No cross-workspace views (ARE-585), tested.
  5. Views carry no learner data, tested.
- **Data:** View rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Filter saved views behavior (unit tests).
  - [ ] Filter saved views display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1359 Filter and substitutes

- **Parent / sub-features:** Exam rules: Exam list filters.
- **What it does:** substitutes see only their scope (ARE-846).
- **Rules and edge cases:**
  1. Lists show only exams in scope, tested.
  2. Counts follow the scope, tested.
  3. No hidden exams are hinted at, tested.
  4. Changes are logged, tested.
  5. The log is readable as a table, tested.
- **Data:** Scope rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Filter and substitutes behavior (unit tests).
  - [ ] Filter and substitutes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1360 Accessibility

- **Parent / sub-features:** Exam rules: Exam list filters.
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

### ARE-1361 Export and import

- **Parent / sub-features:** Exam rules: Exam list filters.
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
