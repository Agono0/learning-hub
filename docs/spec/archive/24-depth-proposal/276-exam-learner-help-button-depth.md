# 24.276 Exam learner help button depth (detailed entries)

Header: repo checked at commit d204e39. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1764+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1764 Help model

- **Parent / sub-features:** Exam rules: Learner help button.
- **What it does:** a help button opens plain guidance during a sitting.
- **Rules and edge cases:**
  1. Help covers navigation and saving, tested.
  2. Help never answers questions, tested.
  3. Opening never pauses the timer, tested.
  4. Help text is the teacher's plus product defaults, tested.
  5. It versions with the exam (ARE-378), tested.
- **Data:** Help rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Help model behavior (unit tests).
  - [ ] Help model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1765 Contact

- **Parent / sub-features:** Exam rules: Learner help button.
- **What it does:** help can show how to reach staff.
- **Rules and edge cases:**
  1. Contact text is the teacher's, tested.
  2. No chat is promised, tested.
  3. Contact is shown as plain text, tested.
  4. Direction follows the locale, tested.
  5. Tests cover each, tested.
- **Data:** Contact rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Contact behavior (unit tests).
  - [ ] Contact display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1766 Navigation

- **Parent / sub-features:** Exam rules: Learner help button.
- **What it does:** help links to the rules summary.
- **Rules and edge cases:**
  1. Navigation rules are linked (ARE-025), tested.
  2. Saving rules are linked (ARE-023), tested.
  3. Time rules are linked (ARE-026), tested.
  4. Keyboard use is complete, tested.
  5. Screen readers hear it in order, tested.
- **Data:** Navigation rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Navigation behavior (unit tests).
  - [ ] Navigation display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1767 Logging

- **Parent / sub-features:** Exam rules: Learner help button.
- **What it does:** opening help is not a verdict.
- **Rules and edge cases:**
  1. Staff do not see who opened help, tested.
  2. Counts may be shown without names, tested.
  3. Integrity rules stay separate (ARE-034), tested.
  4. No penalty exists, tested.
  5. Tests cover each, tested.
- **Data:** Logging rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Logging behavior (unit tests).
  - [ ] Logging display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1768 Accessibility

- **Parent / sub-features:** Exam rules: Learner help button.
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

### ARE-1769 Export and import

- **Parent / sub-features:** Exam rules: Learner help button.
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
