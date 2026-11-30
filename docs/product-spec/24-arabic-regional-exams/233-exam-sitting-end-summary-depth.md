# 24.233 Exam sitting end summary depth (detailed entries)

Header: repo checked at commit 6875932. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1506+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1506 Summary content

- **Parent / sub-features:** Exam rules: Sitting end summary.
- **What it does:** after a sitting the teacher sees what happened.
- **Rules and edge cases:**
  1. Counts: submitted, auto-submitted (ARE-026) and not started, tested.
  2. Late entries are listed, tested.
  3. Time additions are listed, tested.
  4. Digits follow the numeral setting, tested.
  5. The table form is the default, tested.
- **Data:** Summary fields.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Summary content behavior (unit tests).
  - [ ] Summary content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1507 Summary privacy

- **Parent / sub-features:** Exam rules: Sitting end summary.
- **What it does:** the summary stays with the teacher.
- **Rules and edge cases:**
  1. Names show only in the teacher's own list, tested.
  2. No ranking, tested.
  3. No device data, tested.
  4. Exports follow the same limits, tested.
  5. Sharing is deliberate and logged, tested.
- **Data:** Privacy rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Summary privacy behavior (unit tests).
  - [ ] Summary privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1508 Summary and follow-up

- **Parent / sub-features:** Exam rules: Sitting end summary.
- **What it does:** the summary links to next steps.
- **Rules and edge cases:**
  1. Links go to marking and release (ARE-909), tested.
  2. Missing papers link to the collection log, tested.
  3. Links are plain, tested.
  4. Nothing happens automatically, tested.
  5. Changes are logged, tested.
- **Data:** Link rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Summary and follow-up behavior (unit tests).
  - [ ] Summary and follow-up display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1509 Summary print

- **Parent / sub-features:** Exam rules: Sitting end summary.
- **What it does:** the summary prints (ARE-246).
- **Rules and edge cases:**
  1. Regional layout applies (ARE-155), tested.
  2. A text form exists, tested.
  3. The page names the exam and date, tested.
  4. Print is logged, tested.
  5. No learner details beyond names, tested.
- **Data:** Print jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Summary print behavior (unit tests).
  - [ ] Summary print display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1510 Accessibility

- **Parent / sub-features:** Exam rules: Sitting end summary.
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

### ARE-1511 Export and import

- **Parent / sub-features:** Exam rules: Sitting end summary.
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
