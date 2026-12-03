# 24.357 Exam staff pinned exams depth (detailed entries)

Header: repo checked at commit 3317f96. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2250+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2250 Pin model

- **Parent / sub-features:** Exam rules: Staff pinned exams.
- **What it does:** staff can pin exams they use most.
- **Rules and edge cases:**
  1. Pins are personal, tested.
  2. A limit is stated, tested.
  3. Pinned exams show first, tested.
  4. Unpin is one action, tested.
  5. Pins never change the exams, tested.
- **Data:** Pin rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Pin model behavior (unit tests).
  - [ ] Pin model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2251 Archiving

- **Parent / sub-features:** Exam rules: Staff pinned exams.
- **What it does:** pins follow archiving (ARE-474).
- **Rules and edge cases:**
  1. Archived exams unpin quietly, tested.
  2. The list says so once, tested.
  3. No data is lost, tested.
  4. Pins are not shared, tested.
  5. Tests cover each, tested.
- **Data:** Archiving rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Archiving behavior (unit tests).
  - [ ] Archiving display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2252 Access

- **Parent / sub-features:** Exam rules: Staff pinned exams.
- **What it does:** pins respect access.
- **Rules and edge cases:**
  1. Lost access removes the pin, tested.
  2. No cross-workspace pins (ARE-585), tested.
  3. Substitutes pin within scope (ARE-846), tested.
  4. Pins are not logged as events, tested.
  5. Tests cover each, tested.
- **Data:** Access rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Access behavior (unit tests).
  - [ ] Access display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2253 Accessibility

- **Parent / sub-features:** Exam rules: Staff pinned exams.
- **What it does:** pinning works with every input method.
- **Rules and edge cases:**
  1. Keyboard use is complete (ARE-121), tested.
  2. Screen readers hear pin state, tested.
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

### ARE-2254 Accessibility

- **Parent / sub-features:** Exam rules: Staff pinned exams.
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

### ARE-2255 Export and import

- **Parent / sub-features:** Exam rules: Staff pinned exams.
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
