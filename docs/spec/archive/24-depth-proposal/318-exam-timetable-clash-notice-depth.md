# 24.318 Exam timetable clash notice depth (detailed entries)

Header: repo checked at commit 6a024e7. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2016+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2016 Notice model

- **Parent / sub-features:** Exam rules: Timetable clash notice.
- **What it does:** staff are warned when a learner has two sittings that overlap.
- **Rules and edge cases:**
  1. The warning names both exams, tested.
  2. It shows before publishing, tested.
  3. It never blocks publishing, tested.
  4. Wording is plain, tested.
  5. It versions with the exam (ARE-378), tested.
- **Data:** Notice rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Notice model behavior (unit tests).
  - [ ] Notice model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2017 Time

- **Parent / sub-features:** Exam rules: Timetable clash notice.
- **What it does:** overlap uses each learner's own end time.
- **Rules and edge cases:**
  1. Extra time is counted (ARE-320), tested.
  2. Timezone rules apply (ARE-453), tested.
  3. Window rules are stated, tested.
  4. Digits follow the numeral setting, tested.
  5. Tests cover each, tested.
- **Data:** Time rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Time behavior (unit tests).
  - [ ] Time display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2018 Privacy

- **Parent / sub-features:** Exam rules: Timetable clash notice.
- **What it does:** the notice shows no accommodation reasons.
- **Rules and edge cases:**
  1. Only times are shown, tested.
  2. Staff only, tested.
  3. Access is logged, tested.
  4. No cross-workspace data (ARE-585), tested.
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

### ARE-2019 Learners

- **Parent / sub-features:** Exam rules: Timetable clash notice.
- **What it does:** learners are told only about their own schedule.
- **Rules and edge cases:**
  1. Notices follow ARE-909, tested.
  2. Changes are listed, tested.
  3. Wording is plain, tested.
  4. Direction follows the locale, tested.
  5. Tests cover each, tested.
- **Data:** Learners rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Learners behavior (unit tests).
  - [ ] Learners display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2020 Accessibility

- **Parent / sub-features:** Exam rules: Timetable clash notice.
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

### ARE-2021 Export and import

- **Parent / sub-features:** Exam rules: Timetable clash notice.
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
