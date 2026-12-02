# 24.185 Exam mark rounding rules depth (detailed entries)

Header: repo checked at commit eee9603. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1218+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1218 Rounding model

- **Parent / sub-features:** Exam rules: Mark rounding.
- **What it does:** teachers choose how totals round.
- **Rules and edge cases:**
  1. Choices are none, nearest whole or nearest half, tested.
  2. The rule shows in the editor, tested.
  3. Rounding applies to totals only, tested.
  4. The rule versions with the exam (ARE-378), tested.
  5. Scale rounding is a separate rule (ARE-1017), tested.
- **Data:** Rounding configs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Rounding model behavior (unit tests).
  - [ ] Rounding model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1219 Rounding display

- **Parent / sub-features:** Exam rules: Mark rounding.
- **What it does:** learners see the rule.
- **Rules and edge cases:**
  1. The rule shows in results, tested.
  2. Raw and rounded marks both show, tested.
  3. Digits follow the numeral setting, tested.
  4. Wording is plain, tested.
  5. The table form is available, tested.
- **Data:** Display rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Rounding display behavior (unit tests).
  - [ ] Rounding display display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1220 Rounding and regrades

- **Parent / sub-features:** Exam rules: Mark rounding.
- **What it does:** regrades keep the same rule.
- **Rules and edge cases:**
  1. The rule is fixed per version, tested.
  2. Changes need a new version, tested.
  3. The change is logged, tested.
  4. Affected learners are listed, tested.
  5. Notices follow the release rules (ARE-909), tested.
- **Data:** Rule history.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Rounding and regrades behavior (unit tests).
  - [ ] Rounding and regrades display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1221 Rounding in exports

- **Parent / sub-features:** Exam rules: Mark rounding.
- **What it does:** exports state the rule.
- **Rules and edge cases:**
  1. Files carry the rule text, tested.
  2. Raw marks stay available, tested.
  3. The file names the exam and date, tested.
  4. Export is logged, tested.
  5. The table form is the default, tested.
- **Data:** Export jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Rounding in exports behavior (unit tests).
  - [ ] Rounding in exports display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1222 Accessibility

- **Parent / sub-features:** Exam rules: Mark rounding.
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

### ARE-1223 Export and import

- **Parent / sub-features:** Exam rules: Mark rounding.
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
