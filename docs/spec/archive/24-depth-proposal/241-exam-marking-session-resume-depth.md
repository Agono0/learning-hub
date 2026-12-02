# 24.241 Exam marking session resume depth (detailed entries)

Header: repo checked at commit e70a565. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1554+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1554 Resume model

- **Parent / sub-features:** Exam rules: Marking session resume.
- **What it does:** marking returns to where the teacher stopped.
- **Rules and edge cases:**
  1. Position is kept per exam, tested.
  2. It is private to the teacher, tested.
  3. Position is a question and attempt, tested.
  4. Digits follow the numeral setting, tested.
  5. Resume is one action, tested.
- **Data:** Position rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Resume model behavior (unit tests).
  - [ ] Resume model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1555 Resume and keyboard

- **Parent / sub-features:** Exam rules: Marking session resume.
- **What it does:** resume works with the marking keyboard flow (ARE-364).
- **Rules and edge cases:**
  1. A shortcut is shown in text, tested.
  2. Focus lands on the saved item, tested.
  3. Tests cover each, tested.
  4. No change to marks, tested.
  5. Screen readers hear the position, tested.
- **Data:** Input rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Resume and keyboard behavior (unit tests).
  - [ ] Resume and keyboard display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1556 Resume and versions

- **Parent / sub-features:** Exam rules: Marking session resume.
- **What it does:** a new version keeps the position when possible (ARE-378).
- **Rules and edge cases:**
  1. Missing items are skipped with a note, tested.
  2. Marks never change by resume, tested.
  3. Changes are logged, tested.
  4. Wording is plain, tested.
  5. Tests cover each, tested.
- **Data:** Version rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Resume and versions behavior (unit tests).
  - [ ] Resume and versions display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1557 Resume privacy

- **Parent / sub-features:** Exam rules: Marking session resume.
- **What it does:** positions are local to the teacher.
- **Rules and edge cases:**
  1. No position data for others, tested.
  2. No timing data is recorded, tested.
  3. Positions clear with one action, tested.
  4. Substitutes start fresh (ARE-846), tested.
  5. Wording is plain, tested.
- **Data:** Privacy rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Resume privacy behavior (unit tests).
  - [ ] Resume privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1558 Accessibility

- **Parent / sub-features:** Exam rules: Marking session resume.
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

### ARE-1559 Export and import

- **Parent / sub-features:** Exam rules: Marking session resume.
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
