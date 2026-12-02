# 24.267 Exam connection lost banner depth (detailed entries)

Header: repo checked at commit 771e095. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1710+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1710 Banner model

- **Parent / sub-features:** Exam rules: Connection lost banner.
- **What it does:** a plain banner tells learners the connection dropped.
- **Rules and edge cases:**
  1. It shows on the first failed save, tested.
  2. It says answers are kept on the device, tested.
  3. It clears when saving works, tested.
  4. It never blames the learner, tested.
  5. Wording is plain, tested.
- **Data:** Banner rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Banner model behavior (unit tests).
  - [ ] Banner model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1711 Saving

- **Parent / sub-features:** Exam rules: Connection lost banner.
- **What it does:** answers keep saving locally.
- **Rules and edge cases:**
  1. Autosave rules apply (ARE-023), tested.
  2. Retries are quiet, tested.
  3. A manual save action exists, tested.
  4. Order of answers is kept, tested.
  5. Tests cover each, tested.
- **Data:** Save rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Saving behavior (unit tests).
  - [ ] Saving display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1712 Time

- **Parent / sub-features:** Exam rules: Connection lost banner.
- **What it does:** time rules stay clear.
- **Rules and edge cases:**
  1. The timer rule is stated in text (ARE-026), tested.
  2. Teachers decide any pause rule (ARE-718), tested.
  3. No pause is promised by the banner, tested.
  4. Staff see the event log, tested.
  5. Events are not verdicts, tested.
- **Data:** Time rules.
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

### ARE-1713 Staff view

- **Parent / sub-features:** Exam rules: Connection lost banner.
- **What it does:** staff can see connection events.
- **Rules and edge cases:**
  1. Events list time and length, tested.
  2. Learners see only their own, tested.
  3. Notes are plain text, tested.
  4. Retention follows the rules, tested.
  5. No cross-workspace access (ARE-585), tested.
- **Data:** Event rows.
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

### ARE-1714 Accessibility

- **Parent / sub-features:** Exam rules: Connection lost banner.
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

### ARE-1715 Export and import

- **Parent / sub-features:** Exam rules: Connection lost banner.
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
