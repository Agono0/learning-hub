# 24.381 Exam dictionary use rule depth (detailed entries)

Header: repo checked at commit f0c77b6. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2394+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2394 Rule model

- **Parent / sub-features:** Exam rules: Dictionary use rule.
- **What it does:** teachers state whether a printed dictionary is allowed.
- **Rules and edge cases:**
  1. Choices are allowed, not allowed or language only, tested.
  2. The rule is plain text, tested.
  3. It shows on the cover, tested.
  4. It versions with the exam (ARE-378), tested.
  5. No device lookup is offered, tested.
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

### ARE-2395 Languages

- **Parent / sub-features:** Exam rules: Dictionary use rule.
- **What it does:** the rule can name languages.
- **Rules and edge cases:**
  1. Language tags are set (ARE-480), tested.
  2. Bilingual display follows ARE-481, tested.
  3. Direction follows the locale, tested.
  4. Fonts follow the exam, tested.
  5. Tests cover each, tested.
- **Data:** Languages rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Languages behavior (unit tests).
  - [ ] Languages display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2396 Honesty

- **Parent / sub-features:** Exam rules: Dictionary use rule.
- **What it does:** the rule is the teacher's and is not checked.
- **Rules and edge cases:**
  1. Integrity rules stay separate (ARE-034), tested.
  2. No claim of checking, tested.
  3. Staff decide everything else, tested.
  4. Notes are plain text, tested.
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

### ARE-2397 Accessibility

- **Parent / sub-features:** Exam rules: Dictionary use rule.
- **What it does:** the rule works with every input method.
- **Rules and edge cases:**
  1. Keyboard use is complete (ARE-121), tested.
  2. Screen readers hear it, tested.
  3. Large text works, tested.
  4. Print package follows ARE-525, tested.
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

### ARE-2398 Accessibility

- **Parent / sub-features:** Exam rules: Dictionary use rule.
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

### ARE-2399 Export and import

- **Parent / sub-features:** Exam rules: Dictionary use rule.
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
