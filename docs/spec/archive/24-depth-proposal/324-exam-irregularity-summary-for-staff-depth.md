# 24.324 Exam irregularity summary for staff depth (detailed entries)

Header: repo checked at commit 6a024e7. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2052+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2052 Summary model

- **Parent / sub-features:** Exam rules: Irregularity summary.
- **What it does:** staff see one page of logged events for a sitting.
- **Rules and edge cases:**
  1. It lists incident entries and connection events, tested.
  2. It shows counts and times, tested.
  3. It is staff only, tested.
  4. It never states a verdict, tested.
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

### ARE-2053 Integrity

- **Parent / sub-features:** Exam rules: Irregularity summary.
- **What it does:** the page supports staff decisions.
- **Rules and edge cases:**
  1. Integrity rules apply (ARE-034), tested.
  2. No automatic penalty, tested.
  3. Notes are plain text, tested.
  4. Staff decide any follow-up, tested.
  5. Tests cover each, tested.
- **Data:** Integrity rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Integrity behavior (unit tests).
  - [ ] Integrity display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2054 Anonymity

- **Parent / sub-features:** Exam rules: Irregularity summary.
- **What it does:** learner names follow the marking mode.
- **Rules and edge cases:**
  1. Candidate numbers can replace names (ARE-361), tested.
  2. Access is logged, tested.
  3. No cross-workspace use (ARE-585), tested.
  4. Substitutes see it within scope (ARE-846), tested.
  5. Tests cover each, tested.
- **Data:** Anonymity rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Anonymity behavior (unit tests).
  - [ ] Anonymity display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2055 Export

- **Parent / sub-features:** Exam rules: Irregularity summary.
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

### ARE-2056 Accessibility

- **Parent / sub-features:** Exam rules: Irregularity summary.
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

### ARE-2057 Export and import

- **Parent / sub-features:** Exam rules: Irregularity summary.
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
