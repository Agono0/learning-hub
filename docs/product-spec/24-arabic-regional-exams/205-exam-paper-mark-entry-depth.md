# 24.205 Exam paper mark entry depth (detailed entries)

Header: repo checked at commit 344d1fc. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1338+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1338 Entry model

- **Parent / sub-features:** Exam rules: Paper mark entry.
- **What it does:** teachers type marks for a paper exam.
- **Rules and edge cases:**
  1. Entry is per question or per total, tested.
  2. Totals are checked against the mark values, tested.
  3. Out-of-range values show a plain message, tested.
  4. Entries keep a history, tested.
  5. Versions are noted (ARE-378), tested.
- **Data:** Mark rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Entry model behavior (unit tests).
  - [ ] Entry model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1339 Entry speed

- **Parent / sub-features:** Exam rules: Paper mark entry.
- **What it does:** entry is fast by keyboard.
- **Rules and edge cases:**
  1. Tab moves to the next learner, tested.
  2. Digits in either set are read, tested.
  3. Entry never auto-submits, tested.
  4. Entries autosave as typed (ARE-023), tested.
  5. Errors are plain text, tested.
- **Data:** Entry state.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Entry speed behavior (unit tests).
  - [ ] Entry speed display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1340 Entry checks

- **Parent / sub-features:** Exam rules: Paper mark entry.
- **What it does:** a second look catches typos.
- **Rules and edge cases:**
  1. Teachers can re-enter a total to check, tested.
  2. Mismatches are listed, not corrected, tested.
  3. Second marking follows ARE-363, tested.
  4. Changes are logged, tested.
  5. The log is readable as a table, tested.
- **Data:** Check rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Entry checks behavior (unit tests).
  - [ ] Entry checks display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1341 Entry and release

- **Parent / sub-features:** Exam rules: Paper mark entry.
- **What it does:** entered marks follow the release rules (ARE-909).
- **Rules and edge cases:**
  1. Nothing shows until release, tested.
  2. The teacher can hold results, tested.
  3. Release is logged, tested.
  4. Undo is one action, tested.
  5. Notices follow the release settings, tested.
- **Data:** Release flags.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Entry and release behavior (unit tests).
  - [ ] Entry and release display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1342 Accessibility

- **Parent / sub-features:** Exam rules: Paper mark entry.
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

### ARE-1343 Export and import

- **Parent / sub-features:** Exam rules: Paper mark entry.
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
