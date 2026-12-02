# 24.165 Exam workspace difficulty rating depth (detailed entries)

Header: repo checked at commit 534a352. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1098+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1098 Teacher difficulty tag

- **Parent / sub-features:** Exam rules: Difficulty rating.
- **What it does:** teachers tag questions easy, medium or hard.
- **Rules and edge cases:**
  1. Tags are optional, tested.
  2. Tags are private to teachers, tested.
  3. Tags version with the question (ARE-378), tested.
  4. The editor outline (ARE-419) can filter by tag, tested.
  5. Tags never show to learners unless the teacher chooses, tested.
- **Data:** Tag values.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Teacher difficulty tag behavior (unit tests).
  - [ ] Teacher difficulty tag display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1099 Observed difficulty

- **Parent / sub-features:** Exam rules: Difficulty rating.
- **What it does:** results show the share of correct answers.
- **Rules and edge cases:**
  1. Shown after a minimum number of attempts of five [unverified], tested.
  2. Values hide below the threshold, tested.
  3. Versions are marked where changed, tested.
  4. The table form is available, tested.
  5. No learner names appear, tested.
- **Data:** Computed values.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Observed difficulty behavior (unit tests).
  - [ ] Observed difficulty display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1100 Difficulty comparison

- **Parent / sub-features:** Exam rules: Difficulty rating.
- **What it does:** teacher tag and observed value show side by side.
- **Rules and edge cases:**
  1. Large gaps are flagged as a suggestion, tested.
  2. The flag never changes marks, tested.
  3. Dismissing is per question, tested.
  4. No cross-workspace data (ARE-585), tested.
  5. Tests cover each case, tested.
- **Data:** Flags.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Difficulty comparison behavior (unit tests).
  - [ ] Difficulty comparison display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1101 Difficulty balance

- **Parent / sub-features:** Exam rules: Difficulty rating.
- **What it does:** the editor shows the mix of difficulty in an exam.
- **Rules and edge cases:**
  1. Counts per tag, tested.
  2. Targets are optional, tested.
  3. Warnings are suggestions, tested.
  4. Tests cover each, tested.
  5. Duplication (ARE-379) keeps the tags, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Difficulty balance behavior (unit tests).
  - [ ] Difficulty balance display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1102 Difficulty accessibility

- **Parent / sub-features:** Exam rules: Difficulty rating.
- **What it does:** the views work without color.
- **Rules and edge cases:**
  1. Tags have text names, tested.
  2. Charts have tables, tested.
  3. Keyboard use is complete, tested.
  4. Digits follow the numeral setting, tested.
  5. Print layout is readable, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Difficulty accessibility behavior (unit tests).
  - [ ] Difficulty accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1103 Difficulty export

- **Parent / sub-features:** Exam rules: Difficulty rating.
- **What it does:** teachers export difficulty tags and aggregates.
- **Rules and edge cases:**
  1. Export holds tags and aggregates only, tested.
  2. Small groups are omitted, tested.
  3. Files carry the threshold note, tested.
  4. Export is logged, tested.
  5. The table form is the default, tested.
- **Data:** Export jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Difficulty export behavior (unit tests).
  - [ ] Difficulty export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
