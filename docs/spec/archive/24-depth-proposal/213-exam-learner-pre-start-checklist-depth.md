# 24.213 Exam learner pre-start checklist depth (detailed entries)

Header: repo checked at commit 65d4bb8. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1386+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1386 Checklist content

- **Parent / sub-features:** Exam rules: Pre-start checklist.
- **What it does:** the teacher lists what to bring or do before the start.
- **Rules and edge cases:**
  1. Items are the teacher's own text, tested.
  2. Items are optional, tested.
  3. The list shows on the instructions page, tested.
  4. It versions with the exam (ARE-378), tested.
  5. Items are plain wording, tested.
- **Data:** Item rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Checklist content behavior (unit tests).
  - [ ] Checklist content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1387 Checklist ticks

- **Parent / sub-features:** Exam rules: Pre-start checklist.
- **What it does:** learners tick items for themselves.
- **Rules and edge cases:**
  1. Ticks are private to the learner, tested.
  2. Ticks never block the start, tested.
  3. Ticks reset per sitting, tested.
  4. No data reaches the teacher, tested.
  5. Keyboard use is complete, tested.
- **Data:** Tick state.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Checklist ticks behavior (unit tests).
  - [ ] Checklist ticks display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1388 Checklist print

- **Parent / sub-features:** Exam rules: Pre-start checklist.
- **What it does:** the checklist prints with the paper (ARE-246).
- **Rules and edge cases:**
  1. Regional layout applies (ARE-155), tested.
  2. It prints on the cover, tested.
  3. A text form exists (ARE-527), tested.
  4. Reprints keep the version (ARE-525), tested.
  5. Prints are logged, tested.
- **Data:** Print rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Checklist print behavior (unit tests).
  - [ ] Checklist print display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1389 Checklist accommodations

- **Parent / sub-features:** Exam rules: Pre-start checklist.
- **What it does:** accommodation items show to the learner only (ARE-452).
- **Rules and edge cases:**
  1. Items name what is allowed, tested.
  2. No reasons are shown, tested.
  3. Extra time is stated (ARE-320), tested.
  4. Preview with accommodations is available (ARE-1081), tested.
  5. Teachers add items privately, tested.
- **Data:** Item flags.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Checklist accommodations behavior (unit tests).
  - [ ] Checklist accommodations display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1390 Accessibility

- **Parent / sub-features:** Exam rules: Pre-start checklist.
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

### ARE-1391 Export and import

- **Parent / sub-features:** Exam rules: Pre-start checklist.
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
