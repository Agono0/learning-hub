# 24.293 Exam suggested pacing guidance depth (detailed entries)

Header: repo checked at commit e792099. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1866+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1866 Guidance model

- **Parent / sub-features:** Exam rules: Pacing guidance.
- **What it does:** the teacher can suggest time per section.
- **Rules and edge cases:**
  1. Suggestions are plain text, tested.
  2. They never lock sections, tested.
  3. They show in the rules summary, tested.
  4. They version with the exam (ARE-378), tested.
  5. Wording says suggested, tested.
- **Data:** Guidance rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Guidance model behavior (unit tests).
  - [ ] Guidance model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1867 Timer

- **Parent / sub-features:** Exam rules: Pacing guidance.
- **What it does:** the timer rules stay unchanged (ARE-026).
- **Rules and edge cases:**
  1. Timer display follows ARE-717, tested.
  2. Suggestions never end a section, tested.
  3. Extra time scales the suggestion (ARE-320), tested.
  4. Pauses follow ARE-718, tested.
  5. Tests cover each, tested.
- **Data:** Timer rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Timer behavior (unit tests).
  - [ ] Timer display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1868 Display

- **Parent / sub-features:** Exam rules: Pacing guidance.
- **What it does:** guidance shows without distraction.
- **Rules and edge cases:**
  1. It shows on the section start screen, tested.
  2. It can be hidden, tested.
  3. No pop-ups during answers, tested.
  4. Digits follow the numeral setting, tested.
  5. Direction follows the locale, tested.
- **Data:** Display rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Display behavior (unit tests).
  - [ ] Display display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1869 Honesty

- **Parent / sub-features:** Exam rules: Pacing guidance.
- **What it does:** pacing is advice, not a rule.
- **Rules and edge cases:**
  1. No penalty exists, tested.
  2. No tracking of pace by name, tested.
  3. Staff see no pace data, tested.
  4. Integrity rules stay separate (ARE-034), tested.
  5. Tests cover each, tested.
- **Data:** Honesty rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Honesty behavior (unit tests).
  - [ ] Honesty display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1870 Accessibility

- **Parent / sub-features:** Exam rules: Pacing guidance.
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

### ARE-1871 Export and import

- **Parent / sub-features:** Exam rules: Pacing guidance.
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
