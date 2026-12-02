# 24.180 Exam workspace instructions page depth (detailed entries)

Header: repo checked at commit 98d53cc. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1188+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1188 Instructions content

- **Parent / sub-features:** Exam rules: Instructions page.
- **What it does:** each exam can show an instructions page before the start.
- **Rules and edge cases:**
  1. The page is optional, tested.
  2. Text is the teacher's own, tested.
  3. Rich text stays simple, tested.
  4. The page versions with the exam (ARE-378), tested.
  5. Time does not run while it shows, tested.
- **Data:** Page text.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Instructions content behavior (unit tests).
  - [ ] Instructions content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1189 Instructions accessibility

- **Parent / sub-features:** Exam rules: Instructions page.
- **What it does:** the page works with every input method.
- **Rules and edge cases:**
  1. Headings are real headings, tested.
  2. Keyboard use is complete, tested.
  3. Screen readers read it in order, tested.
  4. Large text works, tested.
  5. Direction follows the locale, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Instructions accessibility behavior (unit tests).
  - [ ] Instructions accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1190 Accommodation notes

- **Parent / sub-features:** Exam rules: Instructions page.
- **What it does:** learners see which accommodations apply to them.
- **Rules and edge cases:**
  1. Only their own accommodations show (ARE-452), tested.
  2. Notes are plain text, tested.
  3. Extra time is stated (ARE-320), tested.
  4. Teachers cannot add notes about other learners here, tested.
  5. No reasons are shown, tested.
- **Data:** Display rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Accommodation notes behavior (unit tests).
  - [ ] Accommodation notes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1191 Acknowledgement

- **Parent / sub-features:** Exam rules: Instructions page.
- **What it does:** the teacher can require a tick before the start.
- **Rules and edge cases:**
  1. The tick is off by default, tested.
  2. The wording is the teacher's own, tested.
  3. The tick is logged, tested.
  4. It never blocks assistive tools, tested.
  5. The table form of the log is available, tested.
- **Data:** Ack records.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Acknowledgement behavior (unit tests).
  - [ ] Acknowledgement display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1192 Instructions duplication

- **Parent / sub-features:** Exam rules: Instructions page.
- **What it does:** the page copies with the exam (ARE-379).
- **Rules and edge cases:**
  1. The copy keeps the text, tested.
  2. Dates in the text are flagged for review, tested.
  3. Undo is one action, tested.
  4. No cross-workspace copy unless allowed (ARE-585), tested.
  5. The copy report lists the page, tested.
- **Data:** Copy records.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Instructions duplication behavior (unit tests).
  - [ ] Instructions duplication display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1193 Instructions export

- **Parent / sub-features:** Exam rules: Instructions page.
- **What it does:** teachers export their instructions pages.
- **Rules and edge cases:**
  1. Export holds page text only, tested.
  2. No learner data is included, tested.
  3. The file names the exam and date, tested.
  4. Export is logged, tested.
  5. The text form is the default, tested.
- **Data:** Export jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Instructions export behavior (unit tests).
  - [ ] Instructions export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
