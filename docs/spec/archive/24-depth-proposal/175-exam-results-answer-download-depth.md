# 24.175 Exam results answer download depth (detailed entries)

Header: repo checked at commit 0eb883f. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1158+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1158 Download own answers

- **Parent / sub-features:** Exam rules: Answer download.
- **What it does:** learners download their own answers after release.
- **Rules and edge cases:**
  1. Only the learner's own answers, tested.
  2. Only after the teacher releases answers, tested.
  3. The file is plain text or a printable page, tested.
  4. Download is logged for the learner, tested.
  5. The teacher can turn it off, tested.
- **Data:** Export jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Download own answers behavior (unit tests).
  - [ ] Download own answers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1159 Download content

- **Parent / sub-features:** Exam rules: Answer download.
- **What it does:** the file lists questions, answers and marks as released.
- **Rules and edge cases:**
  1. Keys show only if released, tested.
  2. Marks show only if released, tested.
  3. Version is noted (ARE-378), tested.
  4. Dates follow the workspace calendar setting, tested.
  5. Digits follow the numeral setting, tested.
- **Data:** Fields.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Download content behavior (unit tests).
  - [ ] Download content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1160 Download and privacy

- **Parent / sub-features:** Exam rules: Answer download.
- **What it does:** files hold nothing else.
- **Rules and edge cases:**
  1. No other learner data, tested.
  2. No teacher notes, tested.
  3. No contact data, tested.
  4. No data from other workspaces (ARE-585), tested.
  5. The file states its scope, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Download and privacy behavior (unit tests).
  - [ ] Download and privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1161 Download for parents

- **Parent / sub-features:** Exam rules: Answer download.
- **What it does:** a parent with an allowed link can request a copy through the learner's choice.
- **Rules and edge cases:**
  1. The learner chooses to share, tested.
  2. Sharing names the parent, tested.
  3. The learner can stop sharing, tested.
  4. Shares expire after a set time, tested.
  5. Parents get the same content the learner sees, tested.
- **Data:** Share records.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Download for parents behavior (unit tests).
  - [ ] Download for parents display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1162 Download accessibility

- **Parent / sub-features:** Exam rules: Answer download.
- **What it does:** the page and file work with every input method.
- **Rules and edge cases:**
  1. Real text, not images, tested.
  2. Headings are real headings, tested.
  3. Print layout is readable, tested.
  4. Direction follows the locale, tested.
  5. A text version is available, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Download accessibility behavior (unit tests).
  - [ ] Download accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1163 Download history

- **Parent / sub-features:** Exam rules: Answer download.
- **What it does:** learners see when they downloaded.
- **Rules and edge cases:**
  1. The list shows time and file name, tested.
  2. Delete is one action, tested.
  3. The list is private to the learner, tested.
  4. Teachers do not see it, tested.
  5. Retention follows the workspace rule, tested.
- **Data:** Download log.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Download history behavior (unit tests).
  - [ ] Download history display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
