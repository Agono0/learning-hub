# 24.197 Exam waiting room before start depth (detailed entries)

Header: repo checked at commit 7b9de55. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1290+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1290 Waiting room model

- **Parent / sub-features:** Exam rules: Waiting room.
- **What it does:** learners who arrive early wait on a calm screen.
- **Rules and edge cases:**
  1. The screen shows the exam name and start time, tested.
  2. Time zone follows the workspace, tested.
  3. Digits follow the numeral setting, tested.
  4. No answers can be entered, tested.
  5. The start opens by itself or by the teacher, tested.
- **Data:** Room state.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Waiting room model behavior (unit tests).
  - [ ] Waiting room model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1291 Waiting room checks

- **Parent / sub-features:** Exam rules: Waiting room.
- **What it does:** learners can check their setup.
- **Rules and edge cases:**
  1. Checks are optional and local, tested.
  2. Results are not sent to the teacher, tested.
  3. Text says what each check means, tested.
  4. No device scanning, tested.
  5. Checks work by keyboard, tested.
- **Data:** Check flags.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Waiting room checks behavior (unit tests).
  - [ ] Waiting room checks display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1292 Waiting room and late arrival

- **Parent / sub-features:** Exam rules: Waiting room.
- **What it does:** late arrival follows the late rules.
- **Rules and edge cases:**
  1. The rule shows in text, tested.
  2. The teacher decides entry, tested.
  3. Entry is logged, tested.
  4. Accommodation rules apply (ARE-452), tested.
  5. No reasons are shown, tested.
- **Data:** Entry rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Waiting room and late arrival behavior (unit tests).
  - [ ] Waiting room and late arrival display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1293 Waiting room offline

- **Parent / sub-features:** Exam rules: Waiting room.
- **What it does:** offline packs open without the room.
- **Rules and edge cases:**
  1. The pack shows the start time, tested.
  2. Start follows the device clock note, tested.
  3. The note is plain text, tested.
  4. Sync is later, tested.
  5. Events are logged, tested.
- **Data:** Pack rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Waiting room offline behavior (unit tests).
  - [ ] Waiting room offline display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1294 Accessibility

- **Parent / sub-features:** Exam rules: Waiting room.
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

### ARE-1295 Export and import

- **Parent / sub-features:** Exam rules: Waiting room.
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
