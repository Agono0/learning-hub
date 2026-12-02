# 24.338 Exam sitting close after window depth (detailed entries)

Header: repo checked at commit 015a201. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2136+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2136 Close model

- **Parent / sub-features:** Exam rules: Sitting close after window.
- **What it does:** when the window ends, unstarted sittings close.
- **Rules and edge cases:**
  1. The close time is the window end, tested.
  2. It uses local time (ARE-453), tested.
  3. Started sittings follow their own timer (ARE-026), tested.
  4. Closing is logged, tested.
  5. It versions with the exam (ARE-378), tested.
- **Data:** Close rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Close model behavior (unit tests).
  - [ ] Close model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2137 Learners

- **Parent / sub-features:** Exam rules: Sitting close after window.
- **What it does:** learners see a plain closed notice.
- **Rules and edge cases:**
  1. The notice names the next step, tested.
  2. Makeup routes are the teacher's text, tested.
  3. No reasons are asked, tested.
  4. Notices follow ARE-909, tested.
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

### ARE-2138 Staff

- **Parent / sub-features:** Exam rules: Sitting close after window.
- **What it does:** staff can reopen the window.
- **Rules and edge cases:**
  1. Reopening is one logged action, tested.
  2. Late arrival follows its own rule, tested.
  3. Substitutes act within scope (ARE-846), tested.
  4. Extra time follows ARE-320, tested.
  5. Tests cover each, tested.
- **Data:** Staff rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Staff behavior (unit tests).
  - [ ] Staff display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2139 Accessibility

- **Parent / sub-features:** Exam rules: Sitting close after window.
- **What it does:** the notice works with every input method.
- **Rules and edge cases:**
  1. Screen readers hear it first, tested.
  2. Keyboard use is complete (ARE-121), tested.
  3. Large text works, tested.
  4. Dates follow the locale, tested.
  5. Direction follows the locale, tested.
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

### ARE-2140 Accessibility

- **Parent / sub-features:** Exam rules: Sitting close after window.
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

### ARE-2141 Export and import

- **Parent / sub-features:** Exam rules: Sitting close after window.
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
