# 24.246 Exam sitting access code depth (detailed entries)

Header: repo checked at commit 3dd521d. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1584+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1584 Code model

- **Parent / sub-features:** Exam rules: Sitting access code.
- **What it does:** a sitting can need a short code to start.
- **Rules and edge cases:**
  1. The code is set by the teacher, tested.
  2. It is shown to the room, not sent to learners, tested.
  3. It works only inside the window, tested.
  4. It is per sitting, tested.
  5. Codes are never reused, tested.
- **Data:** Code rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Code model behavior (unit tests).
  - [ ] Code model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1585 Code entry

- **Parent / sub-features:** Exam rules: Sitting access code.
- **What it does:** entering the code is simple.
- **Rules and edge cases:**
  1. The field accepts both digit sets, tested.
  2. Errors are plain, tested.
  3. Attempts are limited and shown, tested.
  4. Keyboard use is complete, tested.
  5. Direction follows the locale, tested.
- **Data:** Entry rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Code entry behavior (unit tests).
  - [ ] Code entry display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1586 Code and accommodations

- **Parent / sub-features:** Exam rules: Sitting access code.
- **What it does:** extra time starts from entry (ARE-452).
- **Rules and edge cases:**
  1. Scaling follows the accommodation, tested.
  2. ARE-320 rules apply, tested.
  3. The start time is logged, tested.
  4. No reasons are shown, tested.
  5. Late entry follows the teacher's rules, tested.
- **Data:** Start rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Code and accommodations behavior (unit tests).
  - [ ] Code and accommodations display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1587 Code honesty

- **Parent / sub-features:** Exam rules: Sitting access code.
- **What it does:** the code is a convenience, not proof of presence.
- **Rules and edge cases:**
  1. Wording says so, tested.
  2. Integrity wording follows ARE-034, tested.
  3. No location data is used, tested.
  4. Codes can be changed mid-window, tested.
  5. Changes are logged, tested.
- **Data:** Wording rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Code honesty behavior (unit tests).
  - [ ] Code honesty display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1588 Accessibility

- **Parent / sub-features:** Exam rules: Sitting access code.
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

### ARE-1589 Export and import

- **Parent / sub-features:** Exam rules: Sitting access code.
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
