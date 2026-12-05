# 24.193 Exam calculator policy depth (detailed entries)

Header: repo checked at commit 7b9de55. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1266+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1266 Policy model

- **Parent / sub-features:** Exam rules: Calculator policy.
- **What it does:** teachers state whether a calculator is allowed.
- **Rules and edge cases:**
  1. Choices are none, basic or own device, tested.
  2. The policy shows before the start, tested.
  3. It shows in the instructions page, tested.
  4. It versions with the exam (ARE-378), tested.
  5. The editor outline (ARE-419) shows it, tested.
- **Data:** Policy configs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Policy model behavior (unit tests).
  - [ ] Policy model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1267 Policy per question

- **Parent / sub-features:** Exam rules: Calculator policy.
- **What it does:** a section or question can differ.
- **Rules and edge cases:**
  1. Section policy overrides the exam policy, tested.
  2. The override shows at that question, tested.
  3. Review shows the policy (ARE-744), tested.
  4. No device checks are made, tested.
  5. Conflicts are flagged in the editor, tested.
- **Data:** Override rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Policy per question behavior (unit tests).
  - [ ] Policy per question display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1268 Basic calculator

- **Parent / sub-features:** Exam rules: Calculator policy.
- **What it does:** a basic on-screen calculator is optional.
- **Rules and edge cases:**
  1. It is off unless the teacher turns it on, tested.
  2. Digits follow the numeral setting, tested.
  3. It works by keyboard, tested.
  4. It stores no data after the exam, tested.
  5. It can be hidden by the learner, tested.
- **Data:** Tool flags.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Basic calculator behavior (unit tests).
  - [ ] Basic calculator display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1269 Policy honesty

- **Parent / sub-features:** Exam rules: Calculator policy.
- **What it does:** the policy is a statement, not enforcement.
- **Rules and edge cases:**
  1. The wording says it is a rule, not a lock, tested.
  2. No device scanning, tested.
  3. Integrity wording follows ARE-034, tested.
  4. Reports use the policy as context only, tested.
  5. Policy text is plain, tested.
- **Data:** Wording rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Policy honesty behavior (unit tests).
  - [ ] Policy honesty display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1270 Accessibility

- **Parent / sub-features:** Exam rules: Calculator policy.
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

### ARE-1271 Export and import

- **Parent / sub-features:** Exam rules: Calculator policy.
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
