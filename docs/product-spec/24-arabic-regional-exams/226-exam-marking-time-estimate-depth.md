# 24.226 Exam marking time estimate depth (detailed entries)

Header: repo checked at commit f242682. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1464+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1464 Estimate model

- **Parent / sub-features:** Exam rules: Marking time estimate.
- **What it does:** teachers see a rough marking time for an exam.
- **Rules and edge cases:**
  1. Estimates use the teacher's own past times, tested.
  2. Estimates are labelled rough, tested.
  3. No data from other teachers, tested.
  4. Digits follow the numeral setting, tested.
  5. Estimates are proposals [unverified], tested.
- **Data:** Estimate fields.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Estimate model behavior (unit tests).
  - [ ] Estimate model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1465 Estimate use

- **Parent / sub-features:** Exam rules: Marking time estimate.
- **What it does:** the estimate helps plan, not judge.
- **Rules and edge cases:**
  1. It never ranks teachers, tested.
  2. It is private to the teacher, tested.
  3. It can be hidden, tested.
  4. Wording is plain, tested.
  5. The table form is available, tested.
- **Data:** Display rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Estimate use behavior (unit tests).
  - [ ] Estimate use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1466 Estimate and allocation

- **Parent / sub-features:** Exam rules: Marking time estimate.
- **What it does:** teams can see a split estimate.
- **Rules and edge cases:**
  1. Each marker sees only their own estimate, tested.
  2. The lead teacher sees the team total, tested.
  3. Changes are logged, tested.
  4. No automatic reallocation, tested.
  5. Wording is plain, tested.
- **Data:** Team rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Estimate and allocation behavior (unit tests).
  - [ ] Estimate and allocation display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1467 Estimate inputs

- **Parent / sub-features:** Exam rules: Marking time estimate.
- **What it does:** inputs are simple counts.
- **Rules and edge cases:**
  1. Counts are attempts and open-answer questions, tested.
  2. Second marking adds a round (ARE-363), tested.
  3. No timing is recorded in the background, tested.
  4. The inputs show in text, tested.
  5. Tests cover each, tested.
- **Data:** Input rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Estimate inputs behavior (unit tests).
  - [ ] Estimate inputs display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1468 Accessibility

- **Parent / sub-features:** Exam rules: Marking time estimate.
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

### ARE-1469 Export and import

- **Parent / sub-features:** Exam rules: Marking time estimate.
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
