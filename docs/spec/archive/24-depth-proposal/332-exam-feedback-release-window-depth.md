# 24.332 Exam feedback release window depth (detailed entries)

Header: repo checked at commit c49e4ec. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2100+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2100 Window model

- **Parent / sub-features:** Exam rules: Feedback release window.
- **What it does:** teachers set when feedback opens and closes for learners.
- **Rules and edge cases:**
  1. Dates are the teacher's, tested.
  2. Closing hides feedback, not marks, tested.
  3. It versions with the exam (ARE-378), tested.
  4. Zone is named (ARE-453), tested.
  5. Wording is plain, tested.
- **Data:** Window rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Window model behavior (unit tests).
  - [ ] Window model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2101 Notices

- **Parent / sub-features:** Exam rules: Feedback release window.
- **What it does:** changes are told once (ARE-909).
- **Rules and edge cases:**
  1. Old and new dates show, tested.
  2. Changes are logged, tested.
  3. No other learner appears, tested.
  4. Wording is plain, tested.
  5. Tests cover each, tested.
- **Data:** Notices rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Notices behavior (unit tests).
  - [ ] Notices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2102 Review

- **Parent / sub-features:** Exam rules: Feedback release window.
- **What it does:** review follows the window (ARE-744).
- **Rules and edge cases:**
  1. Closed feedback shows a plain line, tested.
  2. Marks follow their own release, tested.
  3. Rounding follows ARE-1017, tested.
  4. Exports follow the window, tested.
  5. Tests cover each, tested.
- **Data:** Review rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Review behavior (unit tests).
  - [ ] Review display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2103 Accessibility

- **Parent / sub-features:** Exam rules: Feedback release window.
- **What it does:** the window has a text form.
- **Rules and edge cases:**
  1. Dates follow the locale, tested.
  2. Digits follow the numeral setting, tested.
  3. Keyboard use is complete (ARE-121), tested.
  4. Large text works, tested.
  5. Direction follows the locale, tested.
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

### ARE-2104 Accessibility

- **Parent / sub-features:** Exam rules: Feedback release window.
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

### ARE-2105 Export and import

- **Parent / sub-features:** Exam rules: Feedback release window.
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
