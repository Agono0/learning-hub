# 24.337 Exam mark entry validation messages depth (detailed entries)

Header: repo checked at commit 015a201. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2130+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2130 Message model

- **Parent / sub-features:** Exam rules: Mark entry validation.
- **What it does:** marking fields explain bad values in plain words.
- **Rules and edge cases:**
  1. Messages name the allowed range, tested.
  2. Messages name the step size, tested.
  3. They appear beside the field, tested.
  4. They never clear the typed value, tested.
  5. Wording is plain, tested.
- **Data:** Message rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Message model behavior (unit tests).
  - [ ] Message model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2131 Values

- **Parent / sub-features:** Exam rules: Mark entry validation.
- **What it does:** both digit sets are accepted.
- **Rules and edge cases:**
  1. Entry is normalized, tested.
  2. Decimal mark follows the locale, tested.
  3. Out of range values are refused, tested.
  4. Rounding follows ARE-1017, tested.
  5. Tests cover each, tested.
- **Data:** Values rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Values behavior (unit tests).
  - [ ] Values display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2132 Workflow

- **Parent / sub-features:** Exam rules: Mark entry validation.
- **What it does:** messages never slow marking.
- **Rules and edge cases:**
  1. Keyboard workflow follows ARE-364, tested.
  2. Focus stays in the field, tested.
  3. Saves happen on valid values, tested.
  4. Anonymous marking is unaffected (ARE-361), tested.
  5. Tests cover each, tested.
- **Data:** Workflow rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Workflow behavior (unit tests).
  - [ ] Workflow display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2133 Accessibility

- **Parent / sub-features:** Exam rules: Mark entry validation.
- **What it does:** messages are announced.
- **Rules and edge cases:**
  1. Screen readers hear them politely, tested.
  2. Keyboard use is complete (ARE-121), tested.
  3. Large text works, tested.
  4. Contrast is kept, tested.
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

### ARE-2134 Accessibility

- **Parent / sub-features:** Exam rules: Mark entry validation.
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

### ARE-2135 Export and import

- **Parent / sub-features:** Exam rules: Mark entry validation.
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
