# 24.201 Exam sitting room seating plan depth (detailed entries)

Header: repo checked at commit 344d1fc. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1314+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1314 Plan model

- **Parent / sub-features:** Exam rules: Seating plan.
- **What it does:** a teacher can note a seating plan for a paper sitting.
- **Rules and edge cases:**
  1. Plans are per sitting, tested.
  2. Seats are a simple grid or list, tested.
  3. Names stay in the teacher's workspace, tested.
  4. Plans are optional, tested.
  5. Plans are never shown to learners unless chosen, tested.
- **Data:** Plan rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Plan model behavior (unit tests).
  - [ ] Plan model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1315 Plan accommodations

- **Parent / sub-features:** Exam rules: Seating plan.
- **What it does:** seats can note a need without reasons.
- **Rules and edge cases:**
  1. Notes say what is needed, not why, tested.
  2. Only the teacher sees them, tested.
  3. They follow ARE-452, tested.
  4. No health data is stored, tested.
  5. Edits are logged, tested.
- **Data:** Seat flags.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Plan accommodations behavior (unit tests).
  - [ ] Plan accommodations display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1316 Plan print

- **Parent / sub-features:** Exam rules: Seating plan.
- **What it does:** plans print for the room (ARE-246).
- **Rules and edge cases:**
  1. Print uses the regional layout (ARE-155), tested.
  2. A text list form exists, tested.
  3. Direction follows the locale, tested.
  4. Prints are logged, tested.
  5. Prints hold no reasons, tested.
- **Data:** Print jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Plan print behavior (unit tests).
  - [ ] Plan print display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1317 Plan retention

- **Parent / sub-features:** Exam rules: Seating plan.
- **What it does:** plans are removed with the sitting.
- **Rules and edge cases:**
  1. Archiving keeps the plan until deleted (ARE-474), tested.
  2. Deletion is one action, tested.
  3. Deletion is logged, tested.
  4. No cross-workspace copy (ARE-585), tested.
  5. Duplicates drop names (ARE-379), tested.
- **Data:** Retention rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Plan retention behavior (unit tests).
  - [ ] Plan retention display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1318 Accessibility

- **Parent / sub-features:** Exam rules: Seating plan.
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

### ARE-1319 Export and import

- **Parent / sub-features:** Exam rules: Seating plan.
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
