# 24.174 Exam workspace sitting reminders depth (detailed entries)

Header: repo checked at commit 0eb883f. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1152+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1152 Reminder to learners

- **Parent / sub-features:** Exam rules: Sitting reminders.
- **What it does:** teachers send a reminder before a sitting.
- **Rules and edge cases:**
  1. Reminders are optional, tested.
  2. The teacher picks the time before the sitting, tested.
  3. Reminders carry date, time and zone, tested.
  4. No scores or private notes appear, tested.
  5. Reminders follow quiet hours, tested.
- **Data:** Reminder rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Reminder to learners behavior (unit tests).
  - [ ] Reminder to learners display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1153 Reminder content

- **Parent / sub-features:** Exam rules: Sitting reminders.
- **What it does:** text is short and plain.
- **Rules and edge cases:**
  1. Fixed template with the exam title, tested.
  2. Teachers may add one line, tested.
  3. The line has a length cap, tested.
  4. Language follows the learner's setting, tested.
  5. No automatic translation of the added line, tested.
- **Data:** Template fields.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Reminder content behavior (unit tests).
  - [ ] Reminder content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1154 Reminder audience

- **Parent / sub-features:** Exam rules: Sitting reminders.
- **What it does:** reminders go only to assigned learners.
- **Rules and edge cases:**
  1. Audience comes from the assignment or group, tested.
  2. Removed learners get none, tested.
  3. Parents get one only if linked and allowed, tested.
  4. Tests cover each, tested.
  5. Counts show before sending, tested.
- **Data:** Audience rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Reminder audience behavior (unit tests).
  - [ ] Reminder audience display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1155 Reminder changes

- **Parent / sub-features:** Exam rules: Sitting reminders.
- **What it does:** a changed time sends a change notice.
- **Rules and edge cases:**
  1. The notice shows the old and new time, tested.
  2. Late changes are marked, tested.
  3. Changes are logged, tested.
  4. Learners can see past notices, tested.
  5. Archived exams (ARE-474) send nothing, tested.
- **Data:** Notice log.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Reminder changes behavior (unit tests).
  - [ ] Reminder changes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1156 Reminder accessibility

- **Parent / sub-features:** Exam rules: Sitting reminders.
- **What it does:** notices work for everyone.
- **Rules and edge cases:**
  1. Plain text first, tested.
  2. Calendar file is optional, tested.
  3. Times show with the zone, tested.
  4. Direction follows the locale, tested.
  5. Digits follow the numeral setting, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Reminder accessibility behavior (unit tests).
  - [ ] Reminder accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1157 Reminder export

- **Parent / sub-features:** Exam rules: Sitting reminders.
- **What it does:** teachers export their reminder history.
- **Rules and edge cases:**
  1. Export holds exam, time and audience size, tested.
  2. No learner names are included, tested.
  3. The file names the workspace and date, tested.
  4. Export is logged, tested.
  5. The table form is the default, tested.
- **Data:** Export jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Reminder export behavior (unit tests).
  - [ ] Reminder export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
