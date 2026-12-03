# 24.326 Exam marker assignment by question depth (detailed entries)

Header: repo checked at commit c49e4ec. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2064+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2064 Assignment model

- **Parent / sub-features:** Exam rules: Marker assignment by question.
- **What it does:** a lead can give each marker certain questions.
- **Rules and edge cases:**
  1. Assignment is per question or section, tested.
  2. Markers see only their own stack, tested.
  3. The lead sees all assignments, tested.
  4. Changes are logged, tested.
  5. It versions with the exam (ARE-378), tested.
- **Data:** Assignment rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Assignment model behavior (unit tests).
  - [ ] Assignment model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2065 Anonymity

- **Parent / sub-features:** Exam rules: Marker assignment by question.
- **What it does:** assigned markers see numbers only (ARE-361).
- **Rules and edge cases:**
  1. Names return at release, tested.
  2. The mapping is staff only, tested.
  3. Access is logged, tested.
  4. No cross-workspace use (ARE-585), tested.
  5. Substitutes act within scope (ARE-846), tested.
- **Data:** Anonymity rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Anonymity behavior (unit tests).
  - [ ] Anonymity display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2066 Second marking

- **Parent / sub-features:** Exam rules: Marker assignment by question.
- **What it does:** second marking uses a different marker (ARE-363).
- **Rules and edge cases:**
  1. The tool warns on the same marker, tested.
  2. Warnings never block, tested.
  3. The lead decides, tested.
  4. Changes are logged, tested.
  5. Tests cover each, tested.
- **Data:** Second rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Second marking behavior (unit tests).
  - [ ] Second marking display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2067 Workflow

- **Parent / sub-features:** Exam rules: Marker assignment by question.
- **What it does:** markers work by keyboard (ARE-364).
- **Rules and edge cases:**
  1. Position in the stack is kept, tested.
  2. Progress is a count, not a rank, tested.
  3. Large text works, tested.
  4. Keyboard use is complete (ARE-121), tested.
  5. Direction follows the locale, tested.
- **Data:** Workflow rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Workflow behavior (unit tests).
  - [ ] Workflow display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2068 Accessibility

- **Parent / sub-features:** Exam rules: Marker assignment by question.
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

### ARE-2069 Export and import

- **Parent / sub-features:** Exam rules: Marker assignment by question.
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
