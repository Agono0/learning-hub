# 24.393 Exam interview panel note sheet depth (detailed entries)

Header: repo checked at commit 68ab76f. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2466+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2466 Sheet model

- **Parent / sub-features:** Exam rules: Interview panel note sheet.
- **What it does:** each panel member has a private note sheet.
- **Rules and edge cases:**
  1. Fields are the teacher's, tested.
  2. Notes are plain text, tested.
  3. Notes are staff only, tested.
  4. Each member sees only their own, tested.
  5. It versions with the exam (ARE-378), tested.
- **Data:** Sheet rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Sheet model behavior (unit tests).
  - [ ] Sheet model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2467 Combining

- **Parent / sub-features:** Exam rules: Interview panel note sheet.
- **What it does:** staff can view notes together after the interview.
- **Rules and edge cases:**
  1. Combining is a deliberate action, tested.
  2. Access is logged, tested.
  3. Marks stay a staff decision, tested.
  4. No automatic score is made, tested.
  5. Tests cover each, tested.
- **Data:** Combining rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Combining behavior (unit tests).
  - [ ] Combining display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2468 Privacy

- **Parent / sub-features:** Exam rules: Interview panel note sheet.
- **What it does:** notes follow the marking mode.
- **Rules and edge cases:**
  1. Candidate numbers can replace names (ARE-361), tested.
  2. No cross-workspace use (ARE-585), tested.
  3. Retention follows the rules, tested.
  4. Export is logged, tested.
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

### ARE-2469 Accessibility

- **Parent / sub-features:** Exam rules: Interview panel note sheet.
- **What it does:** the rule works with every input method.
- **Rules and edge cases:**
  1. Keyboard use is complete (ARE-121), tested.
  2. Screen readers hear it, tested.
  3. Large text works, tested.
  4. Direction follows the locale, tested.
  5. Tests cover each, tested.
- **Data:** Accessibility rows.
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

### ARE-2470 Accessibility

- **Parent / sub-features:** Exam rules: Interview panel note sheet.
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

### ARE-2471 Export and import

- **Parent / sub-features:** Exam rules: Interview panel note sheet.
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
