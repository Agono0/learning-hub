# 24.314 Exam sitting window display depth (detailed entries)

Header: repo checked at commit 815de96. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1992+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1992 Display model

- **Parent / sub-features:** Exam rules: Sitting window display.
- **What it does:** learners see when they may start and must finish.
- **Rules and edge cases:**
  1. Start and end are shown as local times, tested.
  2. The zone is named (ARE-453), tested.
  3. Extra time shows as the learner's own end (ARE-320), tested.
  4. Wording is plain, tested.
  5. It versions with the exam (ARE-378), tested.
- **Data:** Display rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Display model behavior (unit tests).
  - [ ] Display model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1993 Changes

- **Parent / sub-features:** Exam rules: Sitting window display.
- **What it does:** window changes are told once.
- **Rules and edge cases:**
  1. Notices follow ARE-909, tested.
  2. Old and new times show, tested.
  3. Changes are logged, tested.
  4. No other learner appears, tested.
  5. Tests cover each, tested.
- **Data:** Changes rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Changes behavior (unit tests).
  - [ ] Changes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1994 Digits and dates

- **Parent / sub-features:** Exam rules: Sitting window display.
- **What it does:** dates follow the locale.
- **Rules and edge cases:**
  1. Digits follow the numeral setting, tested.
  2. Calendar display follows the date settings, tested.
  3. Direction follows the locale, tested.
  4. Week start follows the locale, tested.
  5. Tests cover each, tested.
- **Data:** Digits rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Digits and dates behavior (unit tests).
  - [ ] Digits and dates display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1995 Accessibility

- **Parent / sub-features:** Exam rules: Sitting window display.
- **What it does:** the display has a text form.
- **Rules and edge cases:**
  1. Screen readers hear start and end, tested.
  2. Keyboard use is complete (ARE-121), tested.
  3. Large text works, tested.
  4. Contrast is kept, tested.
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

### ARE-1996 Accessibility

- **Parent / sub-features:** Exam rules: Sitting window display.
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

### ARE-1997 Export and import

- **Parent / sub-features:** Exam rules: Sitting window display.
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
