# 24.135 Exam workspace teacher reminders depth (detailed entries)

Header: repo checked at commit 2c2b9bc. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-918+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-918 Exam task reminders

- **Parent / sub-features:** Exam rules: Teacher reminders.
- **What it does:** teachers set reminders on an exam.
- **Rules and edge cases:**
  1. Reminders are private to the teacher, tested.
  2. A reminder names the exam and a date, tested.
  3. Dates use the workspace calendar setting, tested.
  4. Reminders version with nothing; they are not part of the exam (ARE-378), tested.
  5. Deleted exams delete their reminders, tested.
- **Data:** Reminder rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Exam task reminders behavior (unit tests).
  - [ ] Exam task reminders display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-919 Reminder channels

- **Parent / sub-features:** Exam rules: Teacher reminders.
- **What it does:** reminders arrive in the app by default.
- **Rules and edge cases:**
  1. Email and push are opt-in per teacher, tested.
  2. Quiet hours apply, tested.
  3. Each channel has an off switch, tested.
  4. No learner sees any reminder, tested.
  5. Reminders never contain scores, tested.
- **Data:** Channel prefs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Reminder channels behavior (unit tests).
  - [ ] Reminder channels display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-920 Reminder repeat

- **Parent / sub-features:** Exam rules: Teacher reminders.
- **What it does:** reminders can repeat.
- **Rules and edge cases:**
  1. Repeat choices are none, daily and weekly, tested.
  2. A cap ends repeats after thirty, tested.
  3. Done reminders stop at once, tested.
  4. Snooze is one tap, tested.
  5. Repeats are proposals for default values [unverified], tested.
- **Data:** Repeat rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Reminder repeat behavior (unit tests).
  - [ ] Reminder repeat display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-921 Reminder list

- **Parent / sub-features:** Exam rules: Teacher reminders.
- **What it does:** teachers see all reminders in one list.
- **Rules and edge cases:**
  1. Sorted by date, tested.
  2. Overdue show first, tested.
  3. Filter by exam, tested.
  4. Keyboard navigable, tested.
  5. The list is private to the teacher, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Reminder list behavior (unit tests).
  - [ ] Reminder list display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-922 Reminder handover

- **Parent / sub-features:** Exam rules: Teacher reminders.
- **What it does:** a substitute (ARE-846) can receive chosen reminders.
- **Rules and edge cases:**
  1. Handover is a deliberate owner action, tested.
  2. Only chosen reminders move, tested.
  3. The move is logged, tested.
  4. The owner can revoke, tested.
  5. Revoked reminders vanish for the substitute, tested.
- **Data:** Handover grants.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Reminder handover behavior (unit tests).
  - [ ] Reminder handover display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-923 Reminder export

- **Parent / sub-features:** Exam rules: Teacher reminders.
- **What it does:** teachers export their reminders.
- **Rules and edge cases:**
  1. Export covers the teacher's own reminders, tested.
  2. No learner data is included, tested.
  3. The file names the workspace and date, tested.
  4. Export is logged, tested.
  5. Large exports run in the background, tested.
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
