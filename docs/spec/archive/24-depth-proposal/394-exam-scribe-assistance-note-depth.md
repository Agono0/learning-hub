# 24.394 Exam scribe assistance note depth (detailed entries)

Header: repo checked at commit 68ab76f. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2472+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2472 Note model

- **Parent / sub-features:** Exam rules: Scribe assistance note.
- **What it does:** staff record that a learner uses a scribe.
- **Rules and edge cases:**
  1. The note is staff only, tested.
  2. It shows on the invigilator list, tested.
  3. It carries no reasons, tested.
  4. It versions with the exam (ARE-378), tested.
  5. Wording is plain, tested.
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

### ARE-2473 Time

- **Parent / sub-features:** Exam rules: Scribe assistance note.
- **What it does:** extra time stays separate.
- **Rules and edge cases:**
  1. Extra time follows ARE-320, tested.
  2. Timer follows ARE-026, tested.
  3. Pauses follow ARE-718, tested.
  4. Changes are logged, tested.
  5. Tests cover each, tested.
- **Data:** Time rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Time behavior (unit tests).
  - [ ] Time display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2474 Privacy

- **Parent / sub-features:** Exam rules: Scribe assistance note.
- **What it does:** the note is not visible to other learners.
- **Rules and edge cases:**
  1. No other learner appears, tested.
  2. No cross-workspace use (ARE-585), tested.
  3. Access is logged, tested.
  4. Retention follows the rules, tested.
  5. Tests cover each, tested.
- **Data:** Privacy rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Privacy behavior (unit tests).
  - [ ] Privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2475 Honesty

- **Parent / sub-features:** Exam rules: Scribe assistance note.
- **What it does:** the product records the note and does not check the arrangement.
- **Rules and edge cases:**
  1. Integrity rules stay separate (ARE-034), tested.
  2. No claim of checking, tested.
  3. Staff decide everything else, tested.
  4. Notes are plain text, tested.
  5. Tests cover each, tested.
- **Data:** Honesty rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Honesty behavior (unit tests).
  - [ ] Honesty display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2476 Accessibility

- **Parent / sub-features:** Exam rules: Scribe assistance note.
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

### ARE-2477 Export and import

- **Parent / sub-features:** Exam rules: Scribe assistance note.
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
