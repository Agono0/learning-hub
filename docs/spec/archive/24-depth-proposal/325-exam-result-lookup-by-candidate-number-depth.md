# 24.325 Exam result lookup by candidate number depth (detailed entries)

Header: repo checked at commit 6a024e7. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2058+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2058 Lookup model

- **Parent / sub-features:** Exam rules: Lookup by candidate number.
- **What it does:** staff can find a sitting by candidate number.
- **Rules and edge cases:**
  1. Search accepts either digit set, tested.
  2. Results show the exam and sitting only, tested.
  3. Matches are exact, tested.
  4. Access is logged, tested.
  5. Wording is plain, tested.
- **Data:** Lookup rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Lookup model behavior (unit tests).
  - [ ] Lookup model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2059 Anonymity

- **Parent / sub-features:** Exam rules: Lookup by candidate number.
- **What it does:** lookup respects anonymous marking (ARE-361).
- **Rules and edge cases:**
  1. Names show only to staff allowed by the rule, tested.
  2. Markers see numbers only, tested.
  3. Mapping is staff only, tested.
  4. No cross-workspace use (ARE-585), tested.
  5. Tests cover each, tested.
- **Data:** Anonymity rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Anonymity behavior (unit tests).
  - [ ] Anonymity display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2060 Release

- **Parent / sub-features:** Exam rules: Lookup by candidate number.
- **What it does:** lookup never reveals unreleased marks to learners.
- **Rules and edge cases:**
  1. Release rules follow ARE-909, tested.
  2. Review follows ARE-744, tested.
  3. Bands follow ARE-005, tested.
  4. Rounding follows ARE-1017, tested.
  5. Tests cover each, tested.
- **Data:** Release rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Release behavior (unit tests).
  - [ ] Release display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2061 Accessibility

- **Parent / sub-features:** Exam rules: Lookup by candidate number.
- **What it does:** the lookup works with every input method.
- **Rules and edge cases:**
  1. Labelled controls, tested.
  2. Keyboard use is complete (ARE-121), tested.
  3. Screen readers hear the result count, tested.
  4. Large text works, tested.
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

### ARE-2062 Accessibility

- **Parent / sub-features:** Exam rules: Lookup by candidate number.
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

### ARE-2063 Export and import

- **Parent / sub-features:** Exam rules: Lookup by candidate number.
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
