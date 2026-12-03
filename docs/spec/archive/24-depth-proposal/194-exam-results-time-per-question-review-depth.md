# 24.194 Exam results time per question review depth (detailed entries)

Header: repo checked at commit 7b9de55. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1272+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1272 Time record

- **Parent / sub-features:** Exam rules: Time per question.
- **What it does:** the exam records time per question for review.
- **Rules and edge cases:**
  1. Recording is off unless the teacher turns it on, tested.
  2. Learners are told before the start, tested.
  3. Records are kept with the attempt, tested.
  4. Records follow the retention rules (ARE-474), tested.
  5. Records are logged, tested.
- **Data:** Time records.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Time record behavior (unit tests).
  - [ ] Time record display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1273 Learner view

- **Parent / sub-features:** Exam rules: Time per question.
- **What it does:** learners see their own times in review (ARE-744).
- **Rules and edge cases:**
  1. Times show as text, tested.
  2. Digits follow the numeral setting, tested.
  3. Comparison with advice is optional, tested.
  4. Wording is plain and encouraging, tested.
  5. The table form is available, tested.
- **Data:** Display rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Learner view behavior (unit tests).
  - [ ] Learner view display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1274 Teacher view

- **Parent / sub-features:** Exam rules: Time per question.
- **What it does:** teachers see aggregates.
- **Rules and edge cases:**
  1. Aggregates hide below a threshold of five [unverified], tested.
  2. No learner names appear by default, tested.
  3. Drill-down is deliberate and logged, tested.
  4. No ranking, tested.
  5. Exports follow the same limits, tested.
- **Data:** Aggregates.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Teacher view behavior (unit tests).
  - [ ] Teacher view display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1275 Time and accommodations

- **Parent / sub-features:** Exam rules: Time per question.
- **What it does:** times account for extra time (ARE-452).
- **Rules and edge cases:**
  1. Scaling follows the accommodation, tested.
  2. No reasons are shown, tested.
  3. ARE-320 rules apply, tested.
  4. Aggregates group by scale, tested.
  5. Preview with accommodations is available (ARE-1081), tested.
- **Data:** Scale rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Time and accommodations behavior (unit tests).
  - [ ] Time and accommodations display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1276 Accessibility

- **Parent / sub-features:** Exam rules: Time per question.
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

### ARE-1277 Export and import

- **Parent / sub-features:** Exam rules: Time per question.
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
