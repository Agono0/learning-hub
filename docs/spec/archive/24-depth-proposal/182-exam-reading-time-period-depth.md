# 24.182 Exam reading time period depth (detailed entries)

Header: repo checked at commit eee9603. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1200+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1200 Reading time model

- **Parent / sub-features:** Exam rules: Reading time.
- **What it does:** an exam can start with a reading period where answers are not allowed.
- **Rules and edge cases:**
  1. Reading time is off by default, tested.
  2. Length is set by the teacher, tested.
  3. The main timer does not run during it, tested.
  4. The setting versions with the exam (ARE-378), tested.
  5. The editor outline (ARE-419) shows the period, tested.
- **Data:** Period configs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Reading time model behavior (unit tests).
  - [ ] Reading time model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1201 Reading time display

- **Parent / sub-features:** Exam rules: Reading time.
- **What it does:** learners see the period clearly.
- **Rules and edge cases:**
  1. A separate countdown is shown, tested.
  2. The label says answers are locked, tested.
  3. The end is announced as text, tested.
  4. Digits follow the numeral setting, tested.
  5. Direction follows the locale, tested.
- **Data:** Display rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Reading time display behavior (unit tests).
  - [ ] Reading time display display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1202 Reading time and accommodations

- **Parent / sub-features:** Exam rules: Reading time.
- **What it does:** accommodations apply to the period.
- **Rules and edge cases:**
  1. Extended time can extend the period (ARE-452), tested.
  2. Extra time rules follow ARE-320, tested.
  3. Only the learner's own accommodation shows, tested.
  4. No reasons are shown, tested.
  5. Preview with accommodations is available (ARE-1081), tested.
- **Data:** Rule rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Reading time and accommodations behavior (unit tests).
  - [ ] Reading time and accommodations display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1203 Reading time interruptions

- **Parent / sub-features:** Exam rules: Reading time.
- **What it does:** connection loss does not eat the period.
- **Rules and edge cases:**
  1. Time is kept on the server, tested.
  2. Resume restores the remaining time (ARE-023), tested.
  3. Offline packs use the same rule, tested.
  4. Events are logged, tested.
  5. The log is readable as a table, tested.
- **Data:** Event rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Reading time interruptions behavior (unit tests).
  - [ ] Reading time interruptions display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1204 Accessibility

- **Parent / sub-features:** Exam rules: Reading time.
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

### ARE-1205 Export and import

- **Parent / sub-features:** Exam rules: Reading time.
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
