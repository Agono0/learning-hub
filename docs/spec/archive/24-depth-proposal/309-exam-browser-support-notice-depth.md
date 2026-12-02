# 24.309 Exam browser support notice depth (detailed entries)

Header: repo checked at commit 815de96. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1962+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1962 Notice model

- **Parent / sub-features:** Exam rules: Browser support notice.
- **What it does:** learners see whether their browser can run the exam.
- **Rules and edge cases:**
  1. The check runs before the start, tested.
  2. The notice is plain text, tested.
  3. It names what is missing, tested.
  4. It never blocks without a reason, tested.
  5. It versions with the exam (ARE-378), tested.
- **Data:** Notice rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Notice model behavior (unit tests).
  - [ ] Notice model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1963 Features

- **Parent / sub-features:** Exam rules: Browser support notice.
- **What it does:** checks cover features, not brand names.
- **Rules and edge cases:**
  1. Storage and fonts are checked, tested.
  2. Arabic font support follows ARE-068, tested.
  3. On-screen keyboard follows ARE-062, tested.
  4. Support claims are marked [unverified] until tested, tested.
  5. Tests cover each, tested.
- **Data:** Features rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Features behavior (unit tests).
  - [ ] Features display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1964 Fallbacks

- **Parent / sub-features:** Exam rules: Browser support notice.
- **What it does:** a learner always has a next step.
- **Rules and edge cases:**
  1. A staff contact is shown as the teacher's text, tested.
  2. A paper option is the teacher's choice, tested.
  3. Retry is one action, tested.
  4. No data is sent beyond the check result, tested.
  5. Tests cover each, tested.
- **Data:** Fallbacks rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Fallbacks behavior (unit tests).
  - [ ] Fallbacks display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1965 Accessibility

- **Parent / sub-features:** Exam rules: Browser support notice.
- **What it does:** the notice works with every input method.
- **Rules and edge cases:**
  1. Screen readers hear it first, tested.
  2. Keyboard use is complete (ARE-121), tested.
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

### ARE-1966 Accessibility

- **Parent / sub-features:** Exam rules: Browser support notice.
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

### ARE-1967 Export and import

- **Parent / sub-features:** Exam rules: Browser support notice.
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
