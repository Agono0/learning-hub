# 24.129 Exam workspace teacher notes depth (detailed entries)

Header: repo checked at commit 933b7de. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-882+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-882 Private exam notes

- **Parent / sub-features:** Exam rules: Teacher notes.
- **What it does:** a teacher keeps private notes on an exam.
- **Rules and edge cases:**
  1. Notes are visible only to the author and co-teachers named by the author, tested.
  2. Notes never reach learners or parents, tested.
  3. Notes version with the exam (ARE-378), tested.
  4. Notes have a size limit, tested.
  5. Deleting the exam deletes its notes, tested.
- **Data:** Notes rows per exam.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Private exam notes behavior (unit tests).
  - [ ] Private exam notes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-883 Question-level notes

- **Parent / sub-features:** Exam rules: Teacher notes.
- **What it does:** notes attach to single questions.
- **Rules and edge cases:**
  1. The editor outline (ARE-419) shows a note marker, tested.
  2. Markers never show in the player, tested.
  3. Notes copy with exam duplication (ARE-379) only if the teacher chooses, tested.
  4. Notes carry author and time, tested.
  5. A note can be pinned, tested.
- **Data:** Notes with question reference.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Question-level notes behavior (unit tests).
  - [ ] Question-level notes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-884 Notes after results

- **Parent / sub-features:** Exam rules: Teacher notes.
- **What it does:** teachers add notes after reading results.
- **Rules and edge cases:**
  1. Notes link to the question and a time, never to a learner by default, tested.
  2. Learner-linked notes need an explicit action, tested.
  3. They are excluded from exports unless chosen, tested.
  4. They never feed grading, tested.
  5. They obey the retention rule, tested.
- **Data:** Notes with optional learner reference.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Notes after results behavior (unit tests).
  - [ ] Notes after results display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-885 Notes search

- **Parent / sub-features:** Exam rules: Teacher notes.
- **What it does:** notes can be searched by the teacher.
- **Rules and edge cases:**
  1. Search covers notes only for the teacher's exams, tested.
  2. Results show a snippet, tested.
  3. No cross-workspace search, tested.
  4. Search respects roles, tested.
  5. Empty results say so, tested.
- **Data:** Search index entries.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Notes search behavior (unit tests).
  - [ ] Notes search display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-886 Notes handover

- **Parent / sub-features:** Exam rules: Teacher notes.
- **What it does:** notes move to a substitute on request.
- **Rules and edge cases:**
  1. Handover is a deliberate action by the owner, tested.
  2. The substitute role (ARE-846) sees only the chosen notes, tested.
  3. Handover is logged, tested.
  4. The owner can revoke, tested.
  5. Revoked notes vanish for the substitute, tested.
- **Data:** Handover grants.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Notes handover behavior (unit tests).
  - [ ] Notes handover display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-887 Notes export

- **Parent / sub-features:** Exam rules: Teacher notes.
- **What it does:** teachers export their own notes.
- **Rules and edge cases:**
  1. Export covers the teacher's notes only, tested.
  2. Notes never ride along with learner exports, tested.
  3. The file names the exam and date, tested.
  4. Export is logged, tested.
  5. Large exports run in the background, tested.
- **Data:** Export jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Notes export behavior (unit tests).
  - [ ] Notes export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
