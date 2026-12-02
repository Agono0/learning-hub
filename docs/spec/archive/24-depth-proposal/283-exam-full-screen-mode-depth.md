# 24.283 Exam full screen mode depth (detailed entries)

Header: repo checked at commit 85ed296. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1806+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1806 Mode model

- **Parent / sub-features:** Exam rules: Full screen mode.
- **What it does:** the teacher may ask for full screen during a sitting.
- **Rules and edge cases:**
  1. Choices are off, suggested, or required, tested.
  2. The choice is per exam, tested.
  3. Support depends on the device [unverified], tested.
  4. It versions with the exam (ARE-378), tested.
  5. The rule shows in the rules summary, tested.
- **Data:** Mode rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Mode model behavior (unit tests).
  - [ ] Mode model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1807 Leaving

- **Parent / sub-features:** Exam rules: Full screen mode.
- **What it does:** leaving full screen is handled calmly.
- **Rules and edge cases:**
  1. A plain notice is shown, tested.
  2. Answers stay saved (ARE-023), tested.
  3. Time keeps running (ARE-026), tested.
  4. No automatic penalty, tested.
  5. Events are staff only, tested.
- **Data:** Leaving rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Leaving behavior (unit tests).
  - [ ] Leaving display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1808 Integrity

- **Parent / sub-features:** Exam rules: Full screen mode.
- **What it does:** the mode is an integrity setting, not a verdict (ARE-034).
- **Rules and edge cases:**
  1. Required mode needs a clear start screen, tested.
  2. Staff decide any follow-up, tested.
  3. Events are not verdicts, tested.
  4. Accommodations can change the rule (ARE-452), tested.
  5. Tests cover each, tested.
- **Data:** Integrity rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Integrity behavior (unit tests).
  - [ ] Integrity display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1809 Accessibility

- **Parent / sub-features:** Exam rules: Full screen mode.
- **What it does:** assistive tools are never blocked.
- **Rules and edge cases:**
  1. Screen readers are always allowed, tested.
  2. Large text works, tested.
  3. Alternatives exist (ARE-326), tested.
  4. Keyboard use is complete (ARE-121), tested.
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

### ARE-1810 Accessibility

- **Parent / sub-features:** Exam rules: Full screen mode.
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

### ARE-1811 Export and import

- **Parent / sub-features:** Exam rules: Full screen mode.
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
