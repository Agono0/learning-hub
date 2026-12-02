# 24.257 Exam section by section release depth (detailed entries)

Header: repo checked at commit 2c87261. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1650+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1650 Release model

- **Parent / sub-features:** Exam rules: Section release.
- **What it does:** results can be released one section at a time.
- **Rules and edge cases:**
  1. The teacher picks sections, tested.
  2. Each section has its own release state, tested.
  3. Totals show only when all are released, tested.
  4. Versions are noted (ARE-378), tested.
  5. Release is logged, tested.
- **Data:** Release rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Release model behavior (unit tests).
  - [ ] Release model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1651 Release notices

- **Parent / sub-features:** Exam rules: Section release.
- **What it does:** learners are told what is out (ARE-909).
- **Rules and edge cases:**
  1. Notices name the sections, tested.
  2. Wording is plain, tested.
  3. Digits follow the numeral setting, tested.
  4. Undo is one action until release, tested.
  5. Direction follows the locale, tested.
- **Data:** Notice rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Release notices behavior (unit tests).
  - [ ] Release notices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1652 Release and review

- **Parent / sub-features:** Exam rules: Section release.
- **What it does:** review follows the release (ARE-744).
- **Rules and edge cases:**
  1. Unreleased sections are not hinted at, tested.
  2. Counts show only released items, tested.
  3. Text forms exist, tested.
  4. No other learner appears, tested.
  5. Exports follow the same limits, tested.
- **Data:** Review rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Release and review behavior (unit tests).
  - [ ] Release and review display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1653 Release and rounding

- **Parent / sub-features:** Exam rules: Section release.
- **What it does:** totals use the exam rounding (ARE-1017).
- **Rules and edge cases:**
  1. Partial totals are labelled partial, tested.
  2. Raw and rounded values show, tested.
  3. Changes are logged, tested.
  4. Bands wait for the full total (ARE-005), tested.
  5. Tests cover each, tested.
- **Data:** Rounding rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Release and rounding behavior (unit tests).
  - [ ] Release and rounding display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1654 Accessibility

- **Parent / sub-features:** Exam rules: Section release.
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

### ARE-1655 Export and import

- **Parent / sub-features:** Exam rules: Section release.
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
