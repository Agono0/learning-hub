# 24.365 Exam focus order rules depth (detailed entries)

Header: repo checked at commit 92bfbf1. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2298+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2298 Rule model

- **Parent / sub-features:** Exam rules: Focus order rules.
- **What it does:** keyboard focus moves in a stable, logical order.
- **Rules and edge cases:**
  1. Order follows the reading order, tested.
  2. Stem comes before answers, tested.
  3. Navigation controls come last, tested.
  4. Order is the same on every question type, tested.
  5. It versions with the exam (ARE-378), tested.
- **Data:** Rule rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Rule model behavior (unit tests).
  - [ ] Rule model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2299 Direction

- **Parent / sub-features:** Exam rules: Focus order rules.
- **What it does:** order follows the locale.
- **Rules and edge cases:**
  1. Right to left order is tested, tested.
  2. Mixed text keeps its order, tested.
  3. Direction isolation applies, tested.
  4. Digits follow the numeral setting, tested.
  5. Tests cover each, tested.
- **Data:** Direction rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Direction behavior (unit tests).
  - [ ] Direction display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2300 Dialogs

- **Parent / sub-features:** Exam rules: Focus order rules.
- **What it does:** dialogs trap focus kindly.
- **Rules and edge cases:**
  1. Focus starts on the safe action, tested.
  2. Escape closes where safe, tested.
  3. Focus returns to the trigger, tested.
  4. Timer prompts never steal typed text, tested.
  5. Tests cover each, tested.
- **Data:** Dialogs rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Dialogs behavior (unit tests).
  - [ ] Dialogs display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2301 Testing

- **Parent / sub-features:** Exam rules: Focus order rules.
- **What it does:** order is tested, not assumed.
- **Rules and edge cases:**
  1. Keyboard use is complete (ARE-121), tested.
  2. Screen reader tests cover each type, tested.
  3. Large text keeps the order, tested.
  4. Layout choices keep the order, tested.
  5. Tests cover each, tested.
- **Data:** Testing rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Testing behavior (unit tests).
  - [ ] Testing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2302 Accessibility

- **Parent / sub-features:** Exam rules: Focus order rules.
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

### ARE-2303 Export and import

- **Parent / sub-features:** Exam rules: Focus order rules.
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
