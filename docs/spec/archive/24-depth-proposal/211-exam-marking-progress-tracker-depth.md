# 24.211 Exam marking progress tracker depth (detailed entries)

Header: repo checked at commit 65d4bb8. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1374+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1374 Tracker content

- **Parent / sub-features:** Exam rules: Marking progress tracker.
- **What it does:** teachers see how much marking is done.
- **Rules and edge cases:**
  1. Counts are questions and attempts marked, tested.
  2. Digits follow the numeral setting, tested.
  3. The table form is the default, tested.
  4. Versions are noted (ARE-378), tested.
  5. The view is private to the teacher, tested.
- **Data:** Tracker fields.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Tracker content behavior (unit tests).
  - [ ] Tracker content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1375 Tracker with second marking

- **Parent / sub-features:** Exam rules: Marking progress tracker.
- **What it does:** second marking shows its own progress (ARE-363).
- **Rules and edge cases:**
  1. Each round is separate, tested.
  2. Counts are text, tested.
  3. Conflicts are listed, not resolved, tested.
  4. Changes are logged, tested.
  5. No ranking of markers, tested.
- **Data:** Round rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Tracker with second marking behavior (unit tests).
  - [ ] Tracker with second marking display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1376 Tracker and release

- **Parent / sub-features:** Exam rules: Marking progress tracker.
- **What it does:** the tracker does not release marks.
- **Rules and edge cases:**
  1. Release is a separate action (ARE-909), tested.
  2. The tracker shows the state as text, tested.
  3. Warnings list unmarked items, tested.
  4. Undo is one action, tested.
  5. Changes are logged, tested.
- **Data:** State rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Tracker and release behavior (unit tests).
  - [ ] Tracker and release display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1377 Tracker for substitutes

- **Parent / sub-features:** Exam rules: Marking progress tracker.
- **What it does:** substitutes see their scope only (ARE-846).
- **Rules and edge cases:**
  1. Counts follow the scope, tested.
  2. No hidden items are hinted at, tested.
  3. Changes are logged, tested.
  4. Handover keeps the counts, tested.
  5. The log is readable as a table, tested.
- **Data:** Scope rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Tracker for substitutes behavior (unit tests).
  - [ ] Tracker for substitutes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1378 Accessibility

- **Parent / sub-features:** Exam rules: Marking progress tracker.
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

### ARE-1379 Export and import

- **Parent / sub-features:** Exam rules: Marking progress tracker.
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
