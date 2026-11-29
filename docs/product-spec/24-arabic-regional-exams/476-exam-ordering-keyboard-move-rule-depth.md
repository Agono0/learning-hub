# 24.476 Exam ordering keyboard move rule depth (detailed entries)

Header: repo checked at commit 6442db9. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-3018+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-3018 Question model

- **Parent / sub-features:** Exam rules: Ordering keyboard move rule.
- **What it does:** ordering questions can be answered by keyboard.
- **Rules and edge cases:**
  1. It is optional per question, tested.
  2. Wording is plain, tested.
  3. It versions with the exam (ARE-378), tested.
  4. It prints with the paper (ARE-246), tested.
  5. A text form exists (ARE-527), tested.
- **Data:** Question rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Question model behavior (unit tests).
  - [ ] Question model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-3019 Keys

- **Parent / sub-features:** Exam rules: Ordering keyboard move rule.
- **What it does:** moves use plain keys.
- **Rules and edge cases:**
  1. Up and down move one step, tested.
  2. A key picks and drops, tested.
  3. Keys are listed in help text, tested.
  4. Focus stays on the moved item, tested.
  5. Tests cover each, tested.
- **Data:** Keys rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Keys behavior (unit tests).
  - [ ] Keys display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-3020 Saving

- **Parent / sub-features:** Exam rules: Ordering keyboard move rule.
- **What it does:** answers keep saving.
- **Rules and edge cases:**
  1. Autosave follows ARE-023, tested.
  2. Position is kept (ARE-025), tested.
  3. Timer follows ARE-026, tested.
  4. Extra time stays separate (ARE-320), tested.
  5. Tests cover each, tested.
- **Data:** Saving rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Saving behavior (unit tests).
  - [ ] Saving display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-3021 Accessibility

- **Parent / sub-features:** Exam rules: Ordering keyboard move rule.
- **What it does:** the feature works with every input method.
- **Rules and edge cases:**
  1. Keyboard use is complete (ARE-121), tested.
  2. Screen readers hear it in order, tested.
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

### ARE-3022 Accessibility

- **Parent / sub-features:** Exam rules: Ordering keyboard move rule.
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

### ARE-3023 Export and import

- **Parent / sub-features:** Exam rules: Ordering keyboard move rule.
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
