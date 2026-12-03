# 24.304 Exam learner name header display depth (detailed entries)

Header: repo checked at commit 160a661. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1932+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1932 Display model

- **Parent / sub-features:** Exam rules: Learner name header.
- **What it does:** the sitting header can show the learner name.
- **Rules and edge cases:**
  1. Choices are shown or hidden, tested.
  2. The choice is per exam, tested.
  3. The name is the display name, tested.
  4. It versions with the exam (ARE-378), tested.
  5. Wording is plain, tested.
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

### ARE-1933 Shared devices

- **Parent / sub-features:** Exam rules: Learner name header.
- **What it does:** shown names help on shared devices.
- **Rules and edge cases:**
  1. A sign-out action is easy to find, tested.
  2. No answers show in the header, tested.
  3. Names hide on the end screen, tested.
  4. Large text works, tested.
  5. Tests cover each, tested.
- **Data:** Shared rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Shared devices behavior (unit tests).
  - [ ] Shared devices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1934 Anonymous marking

- **Parent / sub-features:** Exam rules: Learner name header.
- **What it does:** markers never see the header (ARE-361).
- **Rules and edge cases:**
  1. Candidate numbers replace names, tested.
  2. Print follows the same rule (ARE-246), tested.
  3. Access is logged, tested.
  4. Review mode shows only the learner's own (ARE-744), tested.
  5. Tests cover each, tested.
- **Data:** Anonymous rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Anonymous marking behavior (unit tests).
  - [ ] Anonymous marking display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1935 Arabic names

- **Parent / sub-features:** Exam rules: Learner name header.
- **What it does:** names keep their direction.
- **Rules and edge cases:**
  1. Direction isolation applies, tested.
  2. Fonts follow the exam (ARE-068), tested.
  3. Long names wrap or shorten safely, tested.
  4. Screen readers hear the full name, tested.
  5. Tests cover each, tested.
- **Data:** Arabic rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Arabic names behavior (unit tests).
  - [ ] Arabic names display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1936 Accessibility

- **Parent / sub-features:** Exam rules: Learner name header.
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

### ARE-1937 Export and import

- **Parent / sub-features:** Exam rules: Learner name header.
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
