# 24.202 Exam paper collection log depth (detailed entries)

Header: repo checked at commit 344d1fc. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1320+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1320 Log model

- **Parent / sub-features:** Exam rules: Paper collection log.
- **What it does:** staff note when papers were handed back.
- **Rules and edge cases:**
  1. The log lists each learner as handed in or not, tested.
  2. Entries are timestamped, tested.
  3. Entries are by the teacher or a substitute (ARE-846), tested.
  4. Edits keep a history, tested.
  5. The table form is the default, tested.
- **Data:** Log rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Log model behavior (unit tests).
  - [ ] Log model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1321 Log and results

- **Parent / sub-features:** Exam rules: Paper collection log.
- **What it does:** the log never changes marks.
- **Rules and edge cases:**
  1. Missing papers show as missing, not zero, tested.
  2. Next steps are the teacher's, tested.
  3. Late rules apply as set by the teacher, tested.
  4. Changes are logged, tested.
  5. No automatic decisions, tested.
- **Data:** State rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Log and results behavior (unit tests).
  - [ ] Log and results display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1322 Log and offline

- **Parent / sub-features:** Exam rules: Paper collection log.
- **What it does:** hybrid sittings use the same log.
- **Rules and edge cases:**
  1. Entries sync later, tested.
  2. Conflicts ask first, tested.
  3. Events are logged, tested.
  4. No learner device is needed, tested.
  5. Entries show their source, tested.
- **Data:** Sync rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Log and offline behavior (unit tests).
  - [ ] Log and offline display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1323 Log retention

- **Parent / sub-features:** Exam rules: Paper collection log.
- **What it does:** the log follows the retention rules.
- **Rules and edge cases:**
  1. Archiving keeps the log (ARE-474), tested.
  2. Deletion is logged, tested.
  3. Exports hold names only if chosen, tested.
  4. No cross-workspace data (ARE-585), tested.
  5. Duplicates drop the log (ARE-379), tested.
- **Data:** Retention rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Log retention behavior (unit tests).
  - [ ] Log retention display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1324 Accessibility

- **Parent / sub-features:** Exam rules: Paper collection log.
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

### ARE-1325 Export and import

- **Parent / sub-features:** Exam rules: Paper collection log.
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
