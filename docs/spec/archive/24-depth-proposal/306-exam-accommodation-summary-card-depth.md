# 24.306 Exam accommodation summary card depth (detailed entries)

Header: repo checked at commit 160a661. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1944+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1944 Card model

- **Parent / sub-features:** Exam rules: Accommodation summary card.
- **What it does:** staff see one card of a learner's accommodations for a sitting.
- **Rules and edge cases:**
  1. The card lists type and value only, tested.
  2. No reasons are shown, tested.
  3. The card is staff only, tested.
  4. It reads from the accommodation rows (ARE-452), tested.
  5. It versions with the exam (ARE-378), tested.
- **Data:** Card rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Card model behavior (unit tests).
  - [ ] Card model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1945 Use

- **Parent / sub-features:** Exam rules: Accommodation summary card.
- **What it does:** the card helps invigilators.
- **Rules and edge cases:**
  1. It prints on request (ARE-246), tested.
  2. A text form exists (ARE-527), tested.
  3. Substitutes see it within scope (ARE-846), tested.
  4. Access is logged, tested.
  5. Tests cover each, tested.
- **Data:** Use rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Use behavior (unit tests).
  - [ ] Use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1946 Time

- **Parent / sub-features:** Exam rules: Accommodation summary card.
- **What it does:** extra time shows as the final end time.
- **Rules and edge cases:**
  1. Extra time follows ARE-320, tested.
  2. Timezone rules apply (ARE-453), tested.
  3. Digits follow the numeral setting, tested.
  4. Direction follows the locale, tested.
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

### ARE-1947 Privacy

- **Parent / sub-features:** Exam rules: Accommodation summary card.
- **What it does:** the card is not shared widely.
- **Rules and edge cases:**
  1. No cross-workspace copy (ARE-585), tested.
  2. No learner sees another's card, tested.
  3. Deletion follows the retention rules, tested.
  4. Archiving follows ARE-474, tested.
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

### ARE-1948 Accessibility

- **Parent / sub-features:** Exam rules: Accommodation summary card.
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

### ARE-1949 Export and import

- **Parent / sub-features:** Exam rules: Accommodation summary card.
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
