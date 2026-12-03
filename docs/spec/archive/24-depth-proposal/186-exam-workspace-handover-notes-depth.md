# 24.186 Exam workspace handover notes depth (detailed entries)

Header: repo checked at commit eee9603. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1224+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1224 Note model

- **Parent / sub-features:** Exam rules: Handover notes.
- **What it does:** a teacher leaves a note for the next teacher or substitute (ARE-846).
- **Rules and edge cases:**
  1. Notes are plain text, tested.
  2. Notes belong to an exam, tested.
  3. Notes show only to staff with the exam, tested.
  4. Edits keep a history, tested.
  5. Length is limited and shown, tested.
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

### ARE-1225 Note visibility

- **Parent / sub-features:** Exam rules: Handover notes.
- **What it does:** notes never reach learners.
- **Rules and edge cases:**
  1. Learner views never include notes, tested.
  2. Exports of learner data exclude notes, tested.
  3. Notes show in the editor outline (ARE-419), tested.
  4. Duplicates drop notes unless chosen (ARE-379), tested.
  5. Visibility is shown before saving, tested.
- **Data:** Visibility flags.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Note visibility behavior (unit tests).
  - [ ] Note visibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1226 Note lifecycle

- **Parent / sub-features:** Exam rules: Handover notes.
- **What it does:** notes close when done.
- **Rules and edge cases:**
  1. A note has open and done states, tested.
  2. Done notes stay readable, tested.
  3. Archiving keeps notes (ARE-474), tested.
  4. Changes are logged, tested.
  5. The log is readable as a table, tested.
- **Data:** State rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Note lifecycle behavior (unit tests).
  - [ ] Note lifecycle display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1227 Note search

- **Parent / sub-features:** Exam rules: Handover notes.
- **What it does:** staff find their notes.
- **Rules and edge cases:**
  1. Search covers the staff member's own exams, tested.
  2. Results show the exam name and date, tested.
  3. No cross-workspace search (ARE-585), tested.
  4. Digits follow the numeral setting, tested.
  5. Direction follows the locale, tested.
- **Data:** Search state.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Note search behavior (unit tests).
  - [ ] Note search display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1228 Accessibility

- **Parent / sub-features:** Exam rules: Handover notes.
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

### ARE-1229 Export and import

- **Parent / sub-features:** Exam rules: Handover notes.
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
