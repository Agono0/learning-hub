# 24.245 Exam braille ready export depth (detailed entries)

Header: repo checked at commit 3dd521d. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1578+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1578 Export model

- **Parent / sub-features:** Exam rules: Braille-ready export.
- **What it does:** a teacher can export an exam in a plain form that braille services can use.
- **Rules and edge cases:**
  1. The export is plain text with simple structure, tested.
  2. No product claim of braille output is made, tested.
  3. Math and diagrams use text alternatives (ARE-326), tested.
  4. The export versions with the exam (ARE-378), tested.
  5. The format is a proposal [unverified], tested.
- **Data:** Export formats.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Export model behavior (unit tests).
  - [ ] Export model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1579 Export contents

- **Parent / sub-features:** Exam rules: Braille-ready export.
- **What it does:** the export keeps order and numbers.
- **Rules and edge cases:**
  1. Question numbers and mark values are kept, tested.
  2. Options keep their labels, tested.
  3. Language tags are kept (ARE-480), tested.
  4. Arabic text keeps its order, tested.
  5. Instructions come first, tested.
- **Data:** Content rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Export contents behavior (unit tests).
  - [ ] Export contents display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1580 Export handling

- **Parent / sub-features:** Exam rules: Braille-ready export.
- **What it does:** the teacher handles the file with care.
- **Rules and edge cases:**
  1. Export is staff only, tested.
  2. Export is logged, tested.
  3. The file names the exam and date, tested.
  4. The file holds no learner data, tested.
  5. Exams in progress are not exported, tested.
- **Data:** Handling rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Export handling behavior (unit tests).
  - [ ] Export handling display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1581 Export and print

- **Parent / sub-features:** Exam rules: Braille-ready export.
- **What it does:** it sits beside the other accessible formats (ARE-527).
- **Rules and edge cases:**
  1. It is one of the listed formats, tested.
  2. The package lists it (ARE-522), tested.
  3. Reprints keep the version (ARE-525), tested.
  4. A text form exists, tested.
  5. Requests are the teacher's own, tested.
- **Data:** Package rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Export and print behavior (unit tests).
  - [ ] Export and print display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1582 Accessibility

- **Parent / sub-features:** Exam rules: Braille-ready export.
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

### ARE-1583 Export and import

- **Parent / sub-features:** Exam rules: Braille-ready export.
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
