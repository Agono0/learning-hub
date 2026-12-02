# 24.250 Exam learner review study notes depth (detailed entries)

Header: repo checked at commit 3dd521d. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1608+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1608 Note model

- **Parent / sub-features:** Exam rules: Review study notes.
- **What it does:** in review a learner can add a private note to a question (ARE-744).
- **Rules and edge cases:**
  1. Notes are text, tested.
  2. Notes are private to the learner, tested.
  3. Notes are tied to the attempt, tested.
  4. Length is limited and shown, tested.
  5. Notes version with the attempt, tested.
- **Data:** Note rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Note model behavior (unit tests).
  - [ ] Note model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1609 Note rules

- **Parent / sub-features:** Exam rules: Review study notes.
- **What it does:** notes never change marks or reach the teacher.
- **Rules and edge cases:**
  1. No teacher access, tested.
  2. No aggregates, tested.
  3. Exports of a learner's own data include notes, tested.
  4. Deletion is one action, tested.
  5. Deletion follows the retention rules (ARE-474), tested.
- **Data:** Privacy rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Note rules behavior (unit tests).
  - [ ] Note rules display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1610 Note and practice

- **Parent / sub-features:** Exam rules: Review study notes.
- **What it does:** notes can sit beside practice suggestions (ARE-316).
- **Rules and edge cases:**
  1. Suggestions are optional, tested.
  2. They never grade, tested.
  3. No cross-workspace data (ARE-585), tested.
  4. The learner can hide them, tested.
  5. Practice labeling stays distinct (ARE-765), tested.
- **Data:** Link rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Note and practice behavior (unit tests).
  - [ ] Note and practice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1611 Note accessibility

- **Parent / sub-features:** Exam rules: Review study notes.
- **What it does:** notes work with every input method.
- **Rules and edge cases:**
  1. Labelled field, tested.
  2. Keyboard use is complete, tested.
  3. Direction follows the note's language, tested.
  4. Large text works, tested.
  5. Screen readers hear the question number, tested.
- **Data:** Access rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Note accessibility behavior (unit tests).
  - [ ] Note accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1612 Accessibility

- **Parent / sub-features:** Exam rules: Review study notes.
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

### ARE-1613 Export and import

- **Parent / sub-features:** Exam rules: Review study notes.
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
