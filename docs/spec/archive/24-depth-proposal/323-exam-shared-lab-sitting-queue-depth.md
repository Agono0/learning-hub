# 24.323 Exam shared lab sitting queue depth (detailed entries)

Header: repo checked at commit 6a024e7. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2046+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2046 Queue model

- **Parent / sub-features:** Exam rules: Shared lab queue.
- **What it does:** when devices are shared, staff run sittings in rounds.
- **Rules and edge cases:**
  1. Each round has a list of learners, tested.
  2. Rounds have their own start times, tested.
  3. The queue is staff only, tested.
  4. Changes are logged, tested.
  5. It versions with the exam (ARE-378), tested.
- **Data:** Queue rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Queue model behavior (unit tests).
  - [ ] Queue model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2047 Time

- **Parent / sub-features:** Exam rules: Shared lab queue.
- **What it does:** each round has its own clock.
- **Rules and edge cases:**
  1. Timer follows ARE-026, tested.
  2. Window display follows ARE-453, tested.
  3. Extra time follows ARE-320, tested.
  4. Late arrival follows its own rule, tested.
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

### ARE-2048 Devices

- **Parent / sub-features:** Exam rules: Shared lab queue.
- **What it does:** a device is clean between rounds.
- **Rules and edge cases:**
  1. No answers stay on screen, tested.
  2. Sign out is easy, tested.
  3. Autosave covers the round (ARE-023), tested.
  4. Restart recovery follows ARE-237, tested.
  5. Tests cover each, tested.
- **Data:** Devices rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Devices behavior (unit tests).
  - [ ] Devices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2049 Fairness

- **Parent / sub-features:** Exam rules: Shared lab queue.
- **What it does:** rounds are stated in advance.
- **Rules and edge cases:**
  1. Learners see their round, tested.
  2. Staff note paper versions per round, tested.
  3. Integrity rules apply (ARE-034), tested.
  4. No automatic penalty, tested.
  5. Tests cover each, tested.
- **Data:** Fairness rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Fairness behavior (unit tests).
  - [ ] Fairness display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2050 Accessibility

- **Parent / sub-features:** Exam rules: Shared lab queue.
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

### ARE-2051 Export and import

- **Parent / sub-features:** Exam rules: Shared lab queue.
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
