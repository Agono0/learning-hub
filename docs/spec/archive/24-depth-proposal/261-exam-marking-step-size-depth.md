# 24.261 Exam marking step size depth (detailed entries)

Header: repo checked at commit 2c87261. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1674+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1674 Step model

- **Parent / sub-features:** Exam rules: Marking step size.
- **What it does:** teachers choose how marks step.
- **Rules and edge cases:**
  1. Choices are whole, half or quarter marks, tested.
  2. The choice is per question, tested.
  3. It versions with the exam (ARE-378), tested.
  4. Mark values must fit the step, tested.
  5. The editor outline (ARE-419) shows it, tested.
- **Data:** Step values.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Step model behavior (unit tests).
  - [ ] Step model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1675 Step in marking

- **Parent / sub-features:** Exam rules: Marking step size.
- **What it does:** marking controls follow the step.
- **Rules and edge cases:**
  1. Keys step by the choice (ARE-364), tested.
  2. Typed values are checked, tested.
  3. Out-of-range values show a plain message, tested.
  4. Digits in either set are read, tested.
  5. Direction follows the locale, tested.
- **Data:** Input rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Step in marking behavior (unit tests).
  - [ ] Step in marking display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1676 Step and totals

- **Parent / sub-features:** Exam rules: Marking step size.
- **What it does:** totals use the exam rounding (ARE-1017).
- **Rules and edge cases:**
  1. Raw and rounded totals show, tested.
  2. Half marks show as decimals in the locale, tested.
  3. Exports state the step, tested.
  4. Changes are logged, tested.
  5. Tests cover each, tested.
- **Data:** Rounding rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Step and totals behavior (unit tests).
  - [ ] Step and totals display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1677 Step accessibility

- **Parent / sub-features:** Exam rules: Marking step size.
- **What it does:** controls work with every input method.
- **Rules and edge cases:**
  1. Labelled controls, tested.
  2. Keyboard use is complete, tested.
  3. Screen readers hear the step, tested.
  4. Large text works, tested.
  5. Touch targets keep the minimum, tested.
- **Data:** Access rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Step accessibility behavior (unit tests).
  - [ ] Step accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1678 Accessibility

- **Parent / sub-features:** Exam rules: Marking step size.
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

### ARE-1679 Export and import

- **Parent / sub-features:** Exam rules: Marking step size.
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
