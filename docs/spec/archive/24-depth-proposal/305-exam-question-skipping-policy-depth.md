# 24.305 Exam question skipping policy depth (detailed entries)

Header: repo checked at commit 160a661. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1938+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1938 Policy model

- **Parent / sub-features:** Exam rules: Question skipping policy.
- **What it does:** the teacher decides whether learners may skip and return.
- **Rules and edge cases:**
  1. Choices are free, forward only or section locked, tested.
  2. The choice is per section, tested.
  3. It shows in the rules summary, tested.
  4. It versions with the exam (ARE-378), tested.
  5. Wording is plain, tested.
- **Data:** Policy rows.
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

### ARE-1939 Navigation

- **Parent / sub-features:** Exam rules: Question skipping policy.
- **What it does:** navigation follows the policy (ARE-025).
- **Rules and edge cases:**
  1. Blocked moves show a plain notice, tested.
  2. Flags still work where allowed, tested.
  3. Answers save as usual (ARE-023), tested.
  4. Keyboard use is complete (ARE-121), tested.
  5. Tests cover each, tested.
- **Data:** Navigation rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Navigation behavior (unit tests).
  - [ ] Navigation display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1940 Submit

- **Parent / sub-features:** Exam rules: Question skipping policy.
- **What it does:** submit rules stay unchanged.
- **Rules and edge cases:**
  1. Unanswered items are listed, tested.
  2. Confirmation follows ARE-392, tested.
  3. Time rules follow ARE-026, tested.
  4. Auto-submit keeps saved answers, tested.
  5. Tests cover each, tested.
- **Data:** Submit rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Submit behavior (unit tests).
  - [ ] Submit display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1941 Accommodations

- **Parent / sub-features:** Exam rules: Question skipping policy.
- **What it does:** policies may change for listed learners (ARE-452).
- **Rules and edge cases:**
  1. Preview with accommodations is available (ARE-1081), tested.
  2. The change is never shown to others, tested.
  3. Alternatives exist (ARE-326), tested.
  4. Changes are logged, tested.
  5. Tests cover each, tested.
- **Data:** Accommodations rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Accommodations behavior (unit tests).
  - [ ] Accommodations display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1942 Accessibility

- **Parent / sub-features:** Exam rules: Question skipping policy.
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

### ARE-1943 Export and import

- **Parent / sub-features:** Exam rules: Question skipping policy.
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
