# 24.187 Exam results class summary page depth (detailed entries)

Header: repo checked at commit eee9603. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1230+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1230 Summary content

- **Parent / sub-features:** Exam rules: Class summary page.
- **What it does:** the page shows a class overview for one exam.
- **Rules and edge cases:**
  1. Content is aggregates only, tested.
  2. Counts hide below a threshold of five [unverified], tested.
  3. No learner names appear by default, tested.
  4. Versions are noted (ARE-378), tested.
  5. Each figure has a text form, tested.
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

### ARE-1231 Summary sharing

- **Parent / sub-features:** Exam rules: Class summary page.
- **What it does:** teachers choose who sees the page.
- **Rules and edge cases:**
  1. It is private to the teacher by default, tested.
  2. Sharing is per exam, tested.
  3. Shared views are logged, tested.
  4. No cross-workspace sharing (ARE-585), tested.
  5. Sharing can be revoked in one action, tested.
- **Data:** Share flags.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Summary sharing behavior (unit tests).
  - [ ] Summary sharing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1232 Summary and weak topics

- **Parent / sub-features:** Exam rules: Class summary page.
- **What it does:** the page can point to weak topics (ARE-316).
- **Rules and edge cases:**
  1. Pointers are optional, tested.
  2. They follow the teacher's tags, tested.
  3. They never grade, tested.
  4. Wording is plain, tested.
  5. Pointers can be hidden, tested.
- **Data:** Link rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Summary and weak topics behavior (unit tests).
  - [ ] Summary and weak topics display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1233 Summary print

- **Parent / sub-features:** Exam rules: Class summary page.
- **What it does:** the page prints cleanly (ARE-246).
- **Rules and edge cases:**
  1. Print uses the regional layout (ARE-155), tested.
  2. Figures print with text forms, tested.
  3. No chart is the only form, tested.
  4. The page names the exam and date, tested.
  5. Print is logged, tested.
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

### ARE-1234 Accessibility

- **Parent / sub-features:** Exam rules: Class summary page.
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

### ARE-1235 Export and import

- **Parent / sub-features:** Exam rules: Class summary page.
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
