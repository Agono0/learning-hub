# 24.240 Exam room invigilation assignment depth (detailed entries)

Header: repo checked at commit e70a565. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1548+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1548 Assignment model

- **Parent / sub-features:** Exam rules: Room invigilation.
- **What it does:** staff are assigned to rooms for a sitting.
- **Rules and edge cases:**
  1. Assignments are per sitting, tested.
  2. A room has one lead, tested.
  3. Names stay in the workspace, tested.
  4. Changes keep a history, tested.
  5. Assignment is the lead teacher's choice, tested.
- **Data:** Assignment rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Assignment model behavior (unit tests).
  - [ ] Assignment model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1549 Assignment notices

- **Parent / sub-features:** Exam rules: Room invigilation.
- **What it does:** staff are told in plain words.
- **Rules and edge cases:**
  1. Notices follow the reminder settings, tested.
  2. Text names the room and time, tested.
  3. Time zone follows the workspace (ARE-453), tested.
  4. Digits follow the numeral setting, tested.
  5. Dismiss is one action, tested.
- **Data:** Notice rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Assignment notices behavior (unit tests).
  - [ ] Assignment notices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1550 Assignment and substitutes

- **Parent / sub-features:** Exam rules: Room invigilation.
- **What it does:** substitutes can cover a room (ARE-846).
- **Rules and edge cases:**
  1. Cover is one action, tested.
  2. Scope is shown, tested.
  3. Changes are logged, tested.
  4. The log is readable as a table, tested.
  5. No access beyond the scope, tested.
- **Data:** Scope rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Assignment and substitutes behavior (unit tests).
  - [ ] Assignment and substitutes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1551 Assignment print

- **Parent / sub-features:** Exam rules: Room invigilation.
- **What it does:** the plan prints for the day (ARE-246).
- **Rules and edge cases:**
  1. Regional layout applies (ARE-155), tested.
  2. A text form exists, tested.
  3. The page names the sitting and date, tested.
  4. Print is logged, tested.
  5. No reasons for accommodations are shown, tested.
- **Data:** Print jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Assignment print behavior (unit tests).
  - [ ] Assignment print display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1552 Accessibility

- **Parent / sub-features:** Exam rules: Room invigilation.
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

### ARE-1553 Export and import

- **Parent / sub-features:** Exam rules: Room invigilation.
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
