# 24.231 Exam recommended practice before sitting depth (detailed entries)

Header: repo checked at commit 6875932. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1494+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1494 Recommendation model

- **Parent / sub-features:** Exam rules: Recommended practice.
- **What it does:** a teacher can list practice items to try before a sitting.
- **Rules and edge cases:**
  1. The list is optional, tested.
  2. Items are the teacher's own picks, tested.
  3. It shows on the instructions page, tested.
  4. It is advice, not a requirement, tested.
  5. It versions with the exam (ARE-378), tested.
- **Data:** List rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Recommendation model behavior (unit tests).
  - [ ] Recommendation model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1495 Recommendation display

- **Parent / sub-features:** Exam rules: Recommended practice.
- **What it does:** learners see the list calmly.
- **Rules and edge cases:**
  1. Wording is plain, tested.
  2. Items open in practice mode, tested.
  3. Practice labeling stays distinct (ARE-765), tested.
  4. The list can be hidden, tested.
  5. Direction follows the locale, tested.
- **Data:** Display rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Recommendation display behavior (unit tests).
  - [ ] Recommendation display display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1496 Recommendation and weak topics

- **Parent / sub-features:** Exam rules: Recommended practice.
- **What it does:** a learner's own weak topics can add items (ARE-316).
- **Rules and edge cases:**
  1. Suggestions are optional, tested.
  2. They are private to the learner, tested.
  3. They never grade, tested.
  4. No cross-workspace data (ARE-585), tested.
  5. The learner can hide them, tested.
- **Data:** Link rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Recommendation and weak topics behavior (unit tests).
  - [ ] Recommendation and weak topics display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1497 Recommendation limits

- **Parent / sub-features:** Exam rules: Recommended practice.
- **What it does:** the list never gates entry.
- **Rules and edge cases:**
  1. Entry never depends on practice, tested.
  2. No tracking for the teacher, tested.
  3. Wording says it is advice, tested.
  4. Changes are logged, tested.
  5. Text is plain, tested.
- **Data:** Rule rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Recommendation limits behavior (unit tests).
  - [ ] Recommendation limits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1498 Accessibility

- **Parent / sub-features:** Exam rules: Recommended practice.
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

### ARE-1499 Export and import

- **Parent / sub-features:** Exam rules: Recommended practice.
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
