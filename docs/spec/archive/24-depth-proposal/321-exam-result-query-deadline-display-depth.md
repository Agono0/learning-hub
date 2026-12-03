# 24.321 Exam result query deadline display depth (detailed entries)

Header: repo checked at commit 6a024e7. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2034+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2034 Display model

- **Parent / sub-features:** Exam rules: Result query deadline.
- **What it does:** learners see until when they may ask about a result.
- **Rules and edge cases:**
  1. The deadline is the teacher's date, tested.
  2. It shows on the result and in the notice, tested.
  3. The zone is named (ARE-453), tested.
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

### ARE-2035 Changes

- **Parent / sub-features:** Exam rules: Result query deadline.
- **What it does:** deadline changes are told once.
- **Rules and edge cases:**
  1. Notices follow ARE-909, tested.
  2. Old and new dates show, tested.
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

### ARE-2036 Honesty

- **Parent / sub-features:** Exam rules: Result query deadline.
- **What it does:** the product shows the date and promises no outcome.
- **Rules and edge cases:**
  1. No claim of a result change, tested.
  2. The route is the teacher's text, tested.
  3. Regrade rules stay separate, tested.
  4. Contact text is the teacher's, tested.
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

### ARE-2037 Accessibility

- **Parent / sub-features:** Exam rules: Result query deadline.
- **What it does:** the date has a text form.
- **Rules and edge cases:**
  1. Dates follow the locale, tested.
  2. Digits follow the numeral setting, tested.
  3. Screen readers hear the date first, tested.
  4. Keyboard use is complete (ARE-121), tested.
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

### ARE-2038 Accessibility

- **Parent / sub-features:** Exam rules: Result query deadline.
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

### ARE-2039 Export and import

- **Parent / sub-features:** Exam rules: Result query deadline.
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
