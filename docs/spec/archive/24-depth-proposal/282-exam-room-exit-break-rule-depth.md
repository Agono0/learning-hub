# 24.282 Exam room exit break rule depth (detailed entries)

Header: repo checked at commit 85ed296. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1800+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1800 Rule model

- **Parent / sub-features:** Exam rules: Room exit break rule.
- **What it does:** for hybrid sittings the teacher records whether short exits are allowed.
- **Rules and edge cases:**
  1. Choices are none, one short exit, or at staff discretion, tested.
  2. The rule is plain text, tested.
  3. It versions with the exam (ARE-378), tested.
  4. It shows in the rules summary, tested.
  5. No health reasons are stored, tested.
- **Data:** Rule rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Rule model behavior (unit tests).
  - [ ] Rule model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1801 Time

- **Parent / sub-features:** Exam rules: Room exit break rule.
- **What it does:** time keeps running unless staff pause it (ARE-718).
- **Rules and edge cases:**
  1. A pause is a staff action, tested.
  2. Pauses are logged, tested.
  3. The log is staff only, tested.
  4. Learners see only their own pauses, tested.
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

### ARE-1802 Screens

- **Parent / sub-features:** Exam rules: Room exit break rule.
- **What it does:** the device stays safe during an exit.
- **Rules and edge cases:**
  1. A lock screen can be used, tested.
  2. Answers stay saved (ARE-023), tested.
  3. No answers show on a locked screen, tested.
  4. Resume needs one action, tested.
  5. Tests cover each, tested.
- **Data:** Screens rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Screens behavior (unit tests).
  - [ ] Screens display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1803 Honesty

- **Parent / sub-features:** Exam rules: Room exit break rule.
- **What it does:** the product records the rule and does not police it.
- **Rules and edge cases:**
  1. Integrity rules apply (ARE-034), tested.
  2. No claim of detection, tested.
  3. Staff decide any follow-up, tested.
  4. Notes are plain text, tested.
  5. Events are not verdicts, tested.
- **Data:** Honesty rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Honesty behavior (unit tests).
  - [ ] Honesty display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1804 Accessibility

- **Parent / sub-features:** Exam rules: Room exit break rule.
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

### ARE-1805 Export and import

- **Parent / sub-features:** Exam rules: Room exit break rule.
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
