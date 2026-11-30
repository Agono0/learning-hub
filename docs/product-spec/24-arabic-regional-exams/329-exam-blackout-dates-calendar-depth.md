# 24.329 Exam blackout dates calendar depth (detailed entries)

Header: repo checked at commit c49e4ec. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2082+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2082 Calendar model

- **Parent / sub-features:** Exam rules: Blackout dates calendar.
- **What it does:** staff mark dates when no sitting may be scheduled.
- **Rules and edge cases:**
  1. Dates are chosen by staff, tested.
  2. Dates are plain labels, tested.
  3. Publishing warns on a clash, tested.
  4. Warnings never block, tested.
  5. It versions with the exam (ARE-378), tested.
- **Data:** Calendar rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Calendar model behavior (unit tests).
  - [ ] Calendar model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2083 Regional dates

- **Parent / sub-features:** Exam rules: Blackout dates calendar.
- **What it does:** regional and religious dates are proposals.
- **Rules and edge cases:**
  1. No dates are preloaded as facts [unverified], tested.
  2. Staff enter their own dates, tested.
  3. Calendar type follows the date settings, tested.
  4. No religious content is shown by default, tested.
  5. Tests cover each, tested.
- **Data:** Regional rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Regional dates behavior (unit tests).
  - [ ] Regional dates display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2084 Time

- **Parent / sub-features:** Exam rules: Blackout dates calendar.
- **What it does:** dates follow local time (ARE-453).
- **Rules and edge cases:**
  1. Week start follows the locale, tested.
  2. Digits follow the numeral setting, tested.
  3. Direction follows the locale, tested.
  4. Zone is named, tested.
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

### ARE-2085 Accessibility

- **Parent / sub-features:** Exam rules: Blackout dates calendar.
- **What it does:** the calendar has a list form.
- **Rules and edge cases:**
  1. Keyboard use is complete (ARE-121), tested.
  2. Screen readers hear each date, tested.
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

### ARE-2086 Accessibility

- **Parent / sub-features:** Exam rules: Blackout dates calendar.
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

### ARE-2087 Export and import

- **Parent / sub-features:** Exam rules: Blackout dates calendar.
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
