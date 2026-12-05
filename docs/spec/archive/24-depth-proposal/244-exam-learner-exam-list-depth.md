# 24.244 Exam learner exam list depth (detailed entries)

Header: repo checked at commit e70a565. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1572+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1572 List content

- **Parent / sub-features:** Exam rules: Learner exam list.
- **What it does:** learners see their exams in one list.
- **Rules and edge cases:**
  1. Items show name, date and state, tested.
  2. States are plain words, tested.
  3. Digits follow the numeral setting, tested.
  4. Time zone follows the workspace (ARE-453), tested.
  5. Archived exams are separate (ARE-474), tested.
- **Data:** List fields.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] List content behavior (unit tests).
  - [ ] List content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1573 List order

- **Parent / sub-features:** Exam rules: Learner exam list.
- **What it does:** the order is useful and fixed by the learner.
- **Rules and edge cases:**
  1. Default is soonest first, tested.
  2. Learners can change the order, tested.
  3. Order persists per device, tested.
  4. Sort state is spoken, tested.
  5. Direction follows the locale, tested.
- **Data:** Order values.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] List order behavior (unit tests).
  - [ ] List order display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1574 List and accommodations

- **Parent / sub-features:** Exam rules: Learner exam list.
- **What it does:** accommodation notes show to the learner only (ARE-452).
- **Rules and edge cases:**
  1. Notes say what applies, tested.
  2. No reasons are shown, tested.
  3. Extra time is stated (ARE-320), tested.
  4. Preview with accommodations is available (ARE-1081), tested.
  5. Teachers see no extra data, tested.
- **Data:** Note rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] List and accommodations behavior (unit tests).
  - [ ] List and accommodations display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1575 List accessibility

- **Parent / sub-features:** Exam rules: Learner exam list.
- **What it does:** the list works with every input method.
- **Rules and edge cases:**
  1. Real list semantics, tested.
  2. Keyboard use is complete, tested.
  3. Screen readers hear state and date, tested.
  4. Large text works, tested.
  5. No color-only state, tested.
- **Data:** Access rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] List accessibility behavior (unit tests).
  - [ ] List accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1576 Accessibility

- **Parent / sub-features:** Exam rules: Learner exam list.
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

### ARE-1577 Export and import

- **Parent / sub-features:** Exam rules: Learner exam list.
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
