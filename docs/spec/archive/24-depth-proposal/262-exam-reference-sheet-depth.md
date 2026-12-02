# 24.262 Exam reference sheet depth (detailed entries)

Header: repo checked at commit 2c87261. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1680+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1680 Sheet model

- **Parent / sub-features:** Exam rules: Reference sheet.
- **What it does:** a teacher can attach a reference sheet such as formulas or a table.
- **Rules and edge cases:**
  1. The sheet is part of the exam, tested.
  2. It opens on request, tested.
  3. Opening never pauses the timer, tested.
  4. It versions with the exam (ARE-378), tested.
  5. Size is limited and shown, tested.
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

### ARE-1681 Sheet accessibility

- **Parent / sub-features:** Exam rules: Reference sheet.
- **What it does:** math and diagrams have alternatives (ARE-326).
- **Rules and edge cases:**
  1. Text alternatives are required, tested.
  2. Keyboard use is complete, tested.
  3. Screen readers hear the structure, tested.
  4. Large text works, tested.
  5. Language tags are set (ARE-480), tested.
- **Data:** Access rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Sheet accessibility behavior (unit tests).
  - [ ] Sheet accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1682 Sheet in print

- **Parent / sub-features:** Exam rules: Reference sheet.
- **What it does:** the sheet prints with the paper (ARE-246).
- **Rules and edge cases:**
  1. It prints as a separate page, tested.
  2. Regional layout applies (ARE-155), tested.
  3. A text form exists (ARE-527), tested.
  4. Reprints keep the version (ARE-525), tested.
  5. The package lists it (ARE-522), tested.
- **Data:** Print rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Sheet in print behavior (unit tests).
  - [ ] Sheet in print display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1683 Sheet honesty

- **Parent / sub-features:** Exam rules: Reference sheet.
- **What it does:** the sheet is the teacher's own material.
- **Rules and edge cases:**
  1. No product-supplied content, tested.
  2. Copies follow the duplication rules (ARE-379), tested.
  3. No cross-workspace copy unless allowed (ARE-585), tested.
  4. Archiving keeps it (ARE-474), tested.
  5. Wording is plain, tested.
- **Data:** Wording rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Sheet honesty behavior (unit tests).
  - [ ] Sheet honesty display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1684 Accessibility

- **Parent / sub-features:** Exam rules: Reference sheet.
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

### ARE-1685 Export and import

- **Parent / sub-features:** Exam rules: Reference sheet.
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
