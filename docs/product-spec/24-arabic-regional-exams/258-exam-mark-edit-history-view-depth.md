# 24.258 Exam mark edit history view depth (detailed entries)

Header: repo checked at commit 2c87261. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1656+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1656 History content

- **Parent / sub-features:** Exam rules: Mark edit history.
- **What it does:** teachers see who changed a mark and when.
- **Rules and edge cases:**
  1. Entries show old and new values, tested.
  2. Entries are timestamped, tested.
  3. Names are staff names, tested.
  4. The view is read only, tested.
  5. Versions are noted (ARE-378), tested.
- **Data:** History rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] History content behavior (unit tests).
  - [ ] History content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1657 History access

- **Parent / sub-features:** Exam rules: Mark edit history.
- **What it does:** access is limited.
- **Rules and edge cases:**
  1. Staff with the exam only, tested.
  2. Substitutes within scope (ARE-846), tested.
  3. Anonymous marking hides learner names (ARE-361), tested.
  4. Access is logged, tested.
  5. No cross-workspace access (ARE-585), tested.
- **Data:** Access rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] History access behavior (unit tests).
  - [ ] History access display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1658 History and learners

- **Parent / sub-features:** Exam rules: Mark edit history.
- **What it does:** learners see corrections, not internal history.
- **Rules and edge cases:**
  1. Corrections follow the correction notice rules, tested.
  2. Internal notes stay private, tested.
  3. Review shows the final marks (ARE-744), tested.
  4. Wording is plain, tested.
  5. Release follows ARE-909, tested.
- **Data:** Visibility rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] History and learners behavior (unit tests).
  - [ ] History and learners display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1659 History export

- **Parent / sub-features:** Exam rules: Mark edit history.
- **What it does:** teachers can save the history.
- **Rules and edge cases:**
  1. The file names the exam and date, tested.
  2. Export is logged, tested.
  3. The table form is the default, tested.
  4. Large exports run in the background, tested.
  5. No learner data beyond the marks, tested.
- **Data:** Export jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] History export behavior (unit tests).
  - [ ] History export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1660 Accessibility

- **Parent / sub-features:** Exam rules: Mark edit history.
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

### ARE-1661 Export and import

- **Parent / sub-features:** Exam rules: Mark edit history.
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
