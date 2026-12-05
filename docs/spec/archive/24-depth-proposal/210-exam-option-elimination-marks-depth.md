# 24.210 Exam option elimination marks depth (detailed entries)

Header: repo checked at commit 65d4bb8. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1368+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1368 Elimination model

- **Parent / sub-features:** Exam rules: Option elimination.
- **What it does:** a learner can cross out options they rule out.
- **Rules and edge cases:**
  1. It is a learner-only aid, tested.
  2. It never changes the answer, tested.
  3. It is on by default for choice questions, tested.
  4. The teacher can turn it off, tested.
  5. Marks are stored with the attempt, tested.
- **Data:** Mark rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Elimination model behavior (unit tests).
  - [ ] Elimination model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1369 Elimination display

- **Parent / sub-features:** Exam rules: Option elimination.
- **What it does:** crossed-out options are clear.
- **Rules and edge cases:**
  1. A line and text state show it, tested.
  2. State is spoken, tested.
  3. Contrast is kept, tested.
  4. Undo is one action, tested.
  5. Direction follows the locale, tested.
- **Data:** Display rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Elimination display behavior (unit tests).
  - [ ] Elimination display display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1370 Elimination in review

- **Parent / sub-features:** Exam rules: Option elimination.
- **What it does:** review shows the marks to the learner only (ARE-744).
- **Rules and edge cases:**
  1. Teachers do not see them by default, tested.
  2. They are not aggregated, tested.
  3. No ranking, tested.
  4. Exports exclude them, tested.
  5. Deletion follows the retention rules (ARE-474), tested.
- **Data:** Review rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Elimination in review behavior (unit tests).
  - [ ] Elimination in review display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1371 Elimination input

- **Parent / sub-features:** Exam rules: Option elimination.
- **What it does:** it works by keyboard and touch.
- **Rules and edge cases:**
  1. A key toggles it, tested.
  2. A long press toggles it, tested.
  3. Targets meet the touch minimum, tested.
  4. Screen readers hear the state, tested.
  5. Time extensions apply as in other types, tested.
- **Data:** Input rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Elimination input behavior (unit tests).
  - [ ] Elimination input display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1372 Accessibility

- **Parent / sub-features:** Exam rules: Option elimination.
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

### ARE-1373 Export and import

- **Parent / sub-features:** Exam rules: Option elimination.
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
