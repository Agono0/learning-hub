# 24.311 Exam duplicate attempt notice depth (detailed entries)

Header: repo checked at commit 815de96. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1974+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1974 Notice model

- **Parent / sub-features:** Exam rules: Duplicate attempt notice.
- **What it does:** a learner who opens a sitting already running elsewhere is told.
- **Rules and edge cases:**
  1. The notice is plain text, tested.
  2. It names the rule, tested.
  3. It offers to continue here, tested.
  4. Continuing signs out the other device, tested.
  5. Multi-device rules apply (ARE-093), tested.
- **Data:** Notice rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Notice model behavior (unit tests).
  - [ ] Notice model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1975 Time

- **Parent / sub-features:** Exam rules: Duplicate attempt notice.
- **What it does:** one sitting has one clock.
- **Rules and edge cases:**
  1. Time follows ARE-026, tested.
  2. The clock never restarts, tested.
  3. Answers come from the saved copy (ARE-023), tested.
  4. Position is kept (ARE-025), tested.
  5. Tests cover each, tested.
- **Data:** Time rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Time behavior (unit tests).
  - [ ] Time display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1976 Staff view

- **Parent / sub-features:** Exam rules: Duplicate attempt notice.
- **What it does:** staff see the switch.
- **Rules and edge cases:**
  1. The event is logged, tested.
  2. Events are not verdicts, tested.
  3. Learners see only their own, tested.
  4. Retention follows the rules, tested.
  5. Tests cover each, tested.
- **Data:** Staff rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Staff view behavior (unit tests).
  - [ ] Staff view display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1977 Accessibility

- **Parent / sub-features:** Exam rules: Duplicate attempt notice.
- **What it does:** the notice works with every input method.
- **Rules and edge cases:**
  1. Focus starts on the safe action, tested.
  2. Screen readers hear the notice, tested.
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

### ARE-1978 Accessibility

- **Parent / sub-features:** Exam rules: Duplicate attempt notice.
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

### ARE-1979 Export and import

- **Parent / sub-features:** Exam rules: Duplicate attempt notice.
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
