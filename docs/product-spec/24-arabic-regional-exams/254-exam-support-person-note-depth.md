# 24.254 Exam support person note depth (detailed entries)

Header: repo checked at commit 2c87261. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1632+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1632 Note model

- **Parent / sub-features:** Exam rules: Support person note.
- **What it does:** a sitting can record that a reader or scribe assisted.
- **Rules and edge cases:**
  1. The note says who assisted by role, not reason, tested.
  2. Notes are staff only, tested.
  3. Notes are per sitting, tested.
  4. Versions are noted (ARE-378), tested.
  5. Notes are plain text, tested.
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

### ARE-1633 Note and accommodations

- **Parent / sub-features:** Exam rules: Support person note.
- **What it does:** the note follows the accommodation (ARE-452).
- **Rules and edge cases:**
  1. No health reasons are stored, tested.
  2. The learner sees their own accommodations only, tested.
  3. ARE-320 rules apply, tested.
  4. Preview with accommodations is available (ARE-1081), tested.
  5. Changes are logged, tested.
- **Data:** Rule rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Note and accommodations behavior (unit tests).
  - [ ] Note and accommodations display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1634 Note and marking

- **Parent / sub-features:** Exam rules: Support person note.
- **What it does:** markers see only what the teacher chooses.
- **Rules and edge cases:**
  1. Anonymous marking hides it (ARE-361), tested.
  2. The note never changes marks, tested.
  3. Review shows nothing about it (ARE-744), tested.
  4. Substitutes see it within scope (ARE-846), tested.
  5. Access is logged, tested.
- **Data:** Visibility rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Note and marking behavior (unit tests).
  - [ ] Note and marking display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1635 Note retention

- **Parent / sub-features:** Exam rules: Support person note.
- **What it does:** notes follow the retention rules.
- **Rules and edge cases:**
  1. Archiving keeps notes until deleted (ARE-474), tested.
  2. Deletion is one action, tested.
  3. Deletion is logged, tested.
  4. No cross-workspace copy (ARE-585), tested.
  5. Duplicates drop notes (ARE-379), tested.
- **Data:** Retention rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Note retention behavior (unit tests).
  - [ ] Note retention display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1636 Accessibility

- **Parent / sub-features:** Exam rules: Support person note.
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

### ARE-1637 Export and import

- **Parent / sub-features:** Exam rules: Support person note.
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
