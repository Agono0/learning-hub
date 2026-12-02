# 24.377 Exam sitting disruption log summary depth (detailed entries)

Header: repo checked at commit 29b67fa. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2370+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2370 Summary model

- **Parent / sub-features:** Exam rules: Disruption log summary.
- **What it does:** staff see one page of stops, resumes and notices for a sitting.
- **Rules and edge cases:**
  1. Entries show time and length, tested.
  2. Entries are staff only, tested.
  3. No verdicts are shown, tested.
  4. It can be saved, tested.
  5. It versions with the exam (ARE-378), tested.
- **Data:** Summary rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Summary model behavior (unit tests).
  - [ ] Summary model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2371 Sources

- **Parent / sub-features:** Exam rules: Disruption log summary.
- **What it does:** the page reads existing logs.
- **Rules and edge cases:**
  1. Stop and resume actions appear, tested.
  2. Correction notices appear, tested.
  3. Connection events appear, tested.
  4. Incident entries appear, tested.
  5. Tests cover each, tested.
- **Data:** Sources rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Sources behavior (unit tests).
  - [ ] Sources display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2372 Privacy

- **Parent / sub-features:** Exam rules: Disruption log summary.
- **What it does:** learner names follow the marking mode.
- **Rules and edge cases:**
  1. Candidate numbers can replace names (ARE-361), tested.
  2. Access is logged, tested.
  3. No cross-workspace use (ARE-585), tested.
  4. Substitutes see it within scope (ARE-846), tested.
  5. Tests cover each, tested.
- **Data:** Privacy rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Privacy behavior (unit tests).
  - [ ] Privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2373 Export

- **Parent / sub-features:** Exam rules: Disruption log summary.
- **What it does:** staff can save the page.
- **Rules and edge cases:**
  1. The file names the exam and date, tested.
  2. Export is logged, tested.
  3. A text form exists (ARE-527), tested.
  4. Print is available (ARE-246), tested.
  5. Tests cover each, tested.
- **Data:** Export rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Export behavior (unit tests).
  - [ ] Export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2374 Accessibility

- **Parent / sub-features:** Exam rules: Disruption log summary.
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

### ARE-2375 Export and import

- **Parent / sub-features:** Exam rules: Disruption log summary.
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
