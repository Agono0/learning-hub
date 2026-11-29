# 24.273 Exam end of sitting screen depth (detailed entries)

Header: repo checked at commit d204e39. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1746+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1746 Screen model

- **Parent / sub-features:** Exam rules: End of sitting screen.
- **What it does:** a closing screen follows submit.
- **Rules and edge cases:**
  1. It confirms the submit (ARE-392), tested.
  2. It names what happens next, tested.
  3. It never shows marks unless released (ARE-909), tested.
  4. Wording is plain, tested.
  5. It versions with the exam (ARE-378), tested.
- **Data:** Screen rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Screen model behavior (unit tests).
  - [ ] Screen model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1747 Receipt

- **Parent / sub-features:** Exam rules: End of sitting screen.
- **What it does:** a receipt can be saved.
- **Rules and edge cases:**
  1. The receipt follows ARE-392, tested.
  2. It lists time and exam name, tested.
  3. It holds no answers, tested.
  4. Print is available (ARE-246), tested.
  5. A text form exists (ARE-527), tested.
- **Data:** Receipt rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Receipt behavior (unit tests).
  - [ ] Receipt display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1748 Next steps

- **Parent / sub-features:** Exam rules: End of sitting screen.
- **What it does:** learners see plain next steps.
- **Rules and edge cases:**
  1. Release timing is the teacher's text, tested.
  2. Appeal info is a link, not a promise, tested.
  3. Contact info is the teacher's, tested.
  4. Direction follows the locale, tested.
  5. Tests cover each, tested.
- **Data:** Next rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Next steps behavior (unit tests).
  - [ ] Next steps display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1749 Shared devices

- **Parent / sub-features:** Exam rules: End of sitting screen.
- **What it does:** the screen supports leaving a shared device.
- **Rules and edge cases:**
  1. A sign-out action is shown, tested.
  2. No answers stay on screen, tested.
  3. Review mode follows release (ARE-744), tested.
  4. Large text works, tested.
  5. Tests cover each, tested.
- **Data:** Shared rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Shared devices behavior (unit tests).
  - [ ] Shared devices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1750 Accessibility

- **Parent / sub-features:** Exam rules: End of sitting screen.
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

### ARE-1751 Export and import

- **Parent / sub-features:** Exam rules: End of sitting screen.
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
