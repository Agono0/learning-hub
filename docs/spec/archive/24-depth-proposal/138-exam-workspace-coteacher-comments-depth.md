# 24.138 Exam workspace co-teacher comments depth (detailed entries)

Header: repo checked at commit c356620. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-936+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-936 Comment threads on questions

- **Parent / sub-features:** Exam rules: Co-teacher comments.
- **What it does:** co-teachers discuss a question in a thread.
- **Rules and edge cases:**
  1. Threads are visible to workspace teachers only, tested.
  2. Threads never show to learners, tested.
  3. Threads version with nothing; they are not part of the exam (ARE-378), tested.
  4. The editor outline (ARE-419) marks questions with open threads, tested.
  5. Deleting the exam deletes its threads, tested.
- **Data:** Thread rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Comment threads on questions behavior (unit tests).
  - [ ] Comment threads on questions display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-937 Comment mentions

- **Parent / sub-features:** Exam rules: Co-teacher comments.
- **What it does:** a comment can mention a co-teacher.
- **Rules and edge cases:**
  1. Mentions list workspace teachers only, tested.
  2. A mention sends one in-app notice, tested.
  3. Notices follow quiet hours, tested.
  4. Learners are never mentioned, tested.
  5. Notices carry no scores, tested.
- **Data:** Mention rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Comment mentions behavior (unit tests).
  - [ ] Comment mentions display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-938 Comment resolve

- **Parent / sub-features:** Exam rules: Co-teacher comments.
- **What it does:** threads can be resolved and reopened.
- **Rules and edge cases:**
  1. Resolve is one action, tested.
  2. Resolved threads collapse, tested.
  3. Reopen is one action, tested.
  4. Resolution is logged with who and when, tested.
  5. Filters show open or resolved, tested.
- **Data:** Status flags.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Comment resolve behavior (unit tests).
  - [ ] Comment resolve display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-939 Comment permissions

- **Parent / sub-features:** Exam rules: Co-teacher comments.
- **What it does:** editing and deleting follow roles.
- **Rules and edge cases:**
  1. Authors edit their own comments, tested.
  2. Workspace owners can delete any, tested.
  3. Substitutes (ARE-846) comment only where allowed, tested.
  4. Deletes leave a short marker, tested.
  5. Roles show in help text, tested.
- **Data:** Role rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Comment permissions behavior (unit tests).
  - [ ] Comment permissions display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-940 Comment history

- **Parent / sub-features:** Exam rules: Co-teacher comments.
- **What it does:** edits keep a short history.
- **Rules and edge cases:**
  1. Edited comments show a marker, tested.
  2. Teachers can view the previous text, tested.
  3. History is kept for a fixed period, a proposal [unverified], tested.
  4. History deletes with the thread, tested.
  5. No history is shown to learners, tested.
- **Data:** History rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Comment history behavior (unit tests).
  - [ ] Comment history display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-941 Comment export

- **Parent / sub-features:** Exam rules: Co-teacher comments.
- **What it does:** teachers export their threads.
- **Rules and edge cases:**
  1. Export covers threads on the teacher's exams, tested.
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
  - [ ] Comment export behavior (unit tests).
  - [ ] Comment export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
