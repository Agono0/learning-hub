# 24.345 Exam moderation meeting pack depth (detailed entries)

Header: repo checked at commit 9c036d3. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2178+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2178 Pack model

- **Parent / sub-features:** Exam rules: Moderation meeting pack.
- **What it does:** a lead can export a set of papers and notes for a meeting.
- **Rules and edge cases:**
  1. The pack lists chosen papers, tested.
  2. It holds marks and marker notes, tested.
  3. It is staff only, tested.
  4. Export is logged, tested.
  5. It versions with the exam (ARE-378), tested.
- **Data:** Pack rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Pack model behavior (unit tests).
  - [ ] Pack model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2179 Anonymity

- **Parent / sub-features:** Exam rules: Moderation meeting pack.
- **What it does:** packs follow the marking mode (ARE-361).
- **Rules and edge cases:**
  1. Candidate numbers replace names, tested.
  2. The mapping stays out of the pack, tested.
  3. No cross-workspace use (ARE-585), tested.
  4. Access is logged, tested.
  5. Tests cover each, tested.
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

### ARE-2180 Format

- **Parent / sub-features:** Exam rules: Moderation meeting pack.
- **What it does:** packs print and save.
- **Rules and edge cases:**
  1. Print follows ARE-246, tested.
  2. A text form exists (ARE-527), tested.
  3. Regional layout applies (ARE-155), tested.
  4. Large packs run in the background, tested.
  5. Tests cover each, tested.
- **Data:** Format rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Format behavior (unit tests).
  - [ ] Format display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2181 After the meeting

- **Parent / sub-features:** Exam rules: Moderation meeting pack.
- **What it does:** changes go through the normal route.
- **Rules and edge cases:**
  1. Marks change only by a deliberate action, tested.
  2. Changes are logged, tested.
  3. Learners are told by the notice rules (ARE-909), tested.
  4. No automatic mark changes, tested.
  5. Tests cover each, tested.
- **Data:** After rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] After the meeting behavior (unit tests).
  - [ ] After the meeting display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2182 Accessibility

- **Parent / sub-features:** Exam rules: Moderation meeting pack.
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

### ARE-2183 Export and import

- **Parent / sub-features:** Exam rules: Moderation meeting pack.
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
