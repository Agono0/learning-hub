# 24.371 Exam emergency stop of sitting depth (detailed entries)

Header: repo checked at commit 29b67fa. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2334+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2334 Action model

- **Parent / sub-features:** Exam rules: Emergency stop of sitting.
- **What it does:** staff can stop all running sittings of an exam at once.
- **Rules and edge cases:**
  1. It is one deliberate action with one confirmation, tested.
  2. A plain notice shows on every screen, tested.
  3. Answers are saved first (ARE-023), tested.
  4. The time of the stop is logged, tested.
  5. It is staff only, tested.
- **Data:** Action rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Action model behavior (unit tests).
  - [ ] Action model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2335 Time

- **Parent / sub-features:** Exam rules: Emergency stop of sitting.
- **What it does:** stopping pauses the clock for all learners.
- **Rules and edge cases:**
  1. Pause rules follow ARE-718, tested.
  2. Timer follows ARE-026, tested.
  3. The stop length is logged, tested.
  4. Extra time stays per learner (ARE-320), tested.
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

### ARE-2336 Learners

- **Parent / sub-features:** Exam rules: Emergency stop of sitting.
- **What it does:** learners see a plain message.
- **Rules and edge cases:**
  1. The message names no reasons, tested.
  2. It says answers are safe, tested.
  3. It says to wait for staff, tested.
  4. Direction follows the locale, tested.
  5. Tests cover each, tested.
- **Data:** Learners rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Learners behavior (unit tests).
  - [ ] Learners display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2337 Integrity

- **Parent / sub-features:** Exam rules: Emergency stop of sitting.
- **What it does:** a stop is not a verdict.
- **Rules and edge cases:**
  1. Integrity rules stay separate (ARE-034), tested.
  2. No automatic penalty, tested.
  3. Staff decide the next step, tested.
  4. Notes are plain text, tested.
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

### ARE-2338 Accessibility

- **Parent / sub-features:** Exam rules: Emergency stop of sitting.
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

### ARE-2339 Export and import

- **Parent / sub-features:** Exam rules: Emergency stop of sitting.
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
