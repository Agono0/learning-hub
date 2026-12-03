# 24.370 Exam non visual time alerts depth (detailed entries)

Header: repo checked at commit 92bfbf1. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2328+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2328 Alert model

- **Parent / sub-features:** Exam rules: Non visual time alerts.
- **What it does:** time warnings can be read out or felt as well as seen.
- **Rules and edge cases:**
  1. Alerts are optional, tested.
  2. Choices are text, spoken or both, tested.
  3. Spoken alerts use the screen reader, tested.
  4. Device vibration is not assumed, tested.
  5. It versions with the exam (ARE-378), tested.
- **Data:** Alert rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Alert model behavior (unit tests).
  - [ ] Alert model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2329 Timer

- **Parent / sub-features:** Exam rules: Non visual time alerts.
- **What it does:** alerts follow the timer rules.
- **Rules and edge cases:**
  1. Timer follows ARE-026, tested.
  2. Display follows ARE-717, tested.
  3. Countdown rules follow ARE-158, tested.
  4. Pauses follow ARE-718, tested.
  5. Tests cover each, tested.
- **Data:** Timer rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Timer behavior (unit tests).
  - [ ] Timer display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2330 Quiet

- **Parent / sub-features:** Exam rules: Non visual time alerts.
- **What it does:** alerts never take over the screen.
- **Rules and edge cases:**
  1. Alerts are short, tested.
  2. They never hide answers, tested.
  3. Frequency is limited, tested.
  4. They can be turned off before the sitting, tested.
  5. Tests cover each, tested.
- **Data:** Quiet rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Quiet behavior (unit tests).
  - [ ] Quiet display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2331 Accommodations

- **Parent / sub-features:** Exam rules: Non visual time alerts.
- **What it does:** alerts can be a default for listed learners (ARE-452).
- **Rules and edge cases:**
  1. Preview with accommodations is available (ARE-1081), tested.
  2. Extra time moves the alerts (ARE-320), tested.
  3. No reasons are stored, tested.
  4. Keyboard use is complete (ARE-121), tested.
  5. Tests cover each, tested.
- **Data:** Accommodations rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Accommodations behavior (unit tests).
  - [ ] Accommodations display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2332 Accessibility

- **Parent / sub-features:** Exam rules: Non visual time alerts.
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

### ARE-2333 Export and import

- **Parent / sub-features:** Exam rules: Non visual time alerts.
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
