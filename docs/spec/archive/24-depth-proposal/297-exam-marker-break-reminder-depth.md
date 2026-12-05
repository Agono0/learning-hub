# 24.297 Exam marker break reminder depth (detailed entries)

Header: repo checked at commit e792099. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1890+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1890 Reminder model

- **Parent / sub-features:** Exam rules: Marker break reminder.
- **What it does:** markers can opt in to a break reminder.
- **Rules and edge cases:**
  1. Reminders are off by default, tested.
  2. Interval is chosen by the marker, tested.
  3. Reminders are plain text, tested.
  4. They never block marking, tested.
  5. They are not shared, tested.
- **Data:** Reminder rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Reminder model behavior (unit tests).
  - [ ] Reminder model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1891 Privacy

- **Parent / sub-features:** Exam rules: Marker break reminder.
- **What it does:** the reminder is personal.
- **Rules and edge cases:**
  1. No data goes to staff, tested.
  2. No marking speed is recorded, tested.
  3. Settings stay on the account, tested.
  4. No cross-workspace use (ARE-585), tested.
  5. Tests cover each, tested.
- **Data:** Privacy rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Privacy behavior (unit tests).
  - [ ] Privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1892 Marking flow

- **Parent / sub-features:** Exam rules: Marker break reminder.
- **What it does:** the reminder fits the marking flow.
- **Rules and edge cases:**
  1. It waits until a mark is saved, tested.
  2. Keyboard workflow follows ARE-364, tested.
  3. Position in the stack is kept, tested.
  4. Anonymous mode is unaffected (ARE-361), tested.
  5. Tests cover each, tested.
- **Data:** Marking rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Marking flow behavior (unit tests).
  - [ ] Marking flow display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1893 Accessibility

- **Parent / sub-features:** Exam rules: Marker break reminder.
- **What it does:** the reminder works with every input method.
- **Rules and edge cases:**
  1. Screen readers hear it politely, tested.
  2. Keyboard use is complete (ARE-121), tested.
  3. Large text works, tested.
  4. Time wording follows the locale, tested.
  5. Tests cover each, tested.
- **Data:** Accessibility rows.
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

### ARE-1894 Accessibility

- **Parent / sub-features:** Exam rules: Marker break reminder.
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

### ARE-1895 Export and import

- **Parent / sub-features:** Exam rules: Marker break reminder.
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
