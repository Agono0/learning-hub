# 24.166 Exam results study plan depth (detailed entries)

Header: repo checked at commit 534a352. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1104+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1104 Study plan suggestion

- **Parent / sub-features:** Exam rules: Study plan.
- **What it does:** after results, the learner can see a short study plan.
- **Rules and edge cases:**
  1. Plans are suggestions only, tested.
  2. Topics come from the teacher's tags, tested.
  3. The plan shows after results release, tested.
  4. Plans are private to the learner, tested.
  5. The learner can hide or delete a plan, tested.
- **Data:** Plan rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Study plan suggestion behavior (unit tests).
  - [ ] Study plan suggestion display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1105 Study plan items

- **Parent / sub-features:** Exam rules: Study plan.
- **What it does:** plan items link to practice (ARE-316).
- **Rules and edge cases:**
  1. Items are short and concrete, tested.
  2. Each item has a topic and a count of questions, tested.
  3. Items never grade, tested.
  4. No cross-workspace data (ARE-585), tested.
  5. Items vanish with the plan, tested.
- **Data:** Item rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Study plan items behavior (unit tests).
  - [ ] Study plan items display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1106 Study plan scheduling

- **Parent / sub-features:** Exam rules: Study plan.
- **What it does:** the learner can add plan items to a personal reminder.
- **Rules and edge cases:**
  1. Reminders are opt in, tested.
  2. Reminders follow quiet hours, tested.
  3. Reminders carry no scores, tested.
  4. Dates use the workspace calendar setting, tested.
  5. The learner can stop them, tested.
- **Data:** Reminder rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Study plan scheduling behavior (unit tests).
  - [ ] Study plan scheduling display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1107 Study plan sharing

- **Parent / sub-features:** Exam rules: Study plan.
- **What it does:** the learner can share a plan with a teacher or parent.
- **Rules and edge cases:**
  1. Sharing is a learner choice where age rules allow, tested.
  2. Sharing names the person, tested.
  3. The learner can stop sharing, tested.
  4. Shares expire after a set time, tested.
  5. Shared plans match what the learner sees, tested.
- **Data:** Share records.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Study plan sharing behavior (unit tests).
  - [ ] Study plan sharing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1108 Study plan accessibility

- **Parent / sub-features:** Exam rules: Study plan.
- **What it does:** the plan works with every input method.
- **Rules and edge cases:**
  1. Labelled controls, tested.
  2. Keyboard use is complete, tested.
  3. Progress is text as well as a bar, tested.
  4. Digits follow the numeral setting, tested.
  5. Direction follows the locale, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Study plan accessibility behavior (unit tests).
  - [ ] Study plan accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1109 Study plan export

- **Parent / sub-features:** Exam rules: Study plan.
- **What it does:** learners export their own plan.
- **Rules and edge cases:**
  1. Export holds only the learner's plan, tested.
  2. No teacher data is included, tested.
  3. The file names the term, tested.
  4. Export is logged, tested.
  5. The text form is the default, tested.
- **Data:** Export jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Study plan export behavior (unit tests).
  - [ ] Study plan export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
