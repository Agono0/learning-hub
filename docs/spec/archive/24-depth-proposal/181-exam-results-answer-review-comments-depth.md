# 24.181 Exam results answer review comments depth (detailed entries)

Header: repo checked at commit 98d53cc. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1194+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1194 Comment model

- **Parent / sub-features:** Exam rules: Answer review comments.
- **What it does:** teachers leave a comment on a learner answer.
- **Rules and edge cases:**
  1. Comments are text, tested.
  2. Comments belong to the answer and attempt, tested.
  3. Edits keep a history, tested.
  4. Comments follow the exam version (ARE-378), tested.
  5. Length is limited and shown, tested.
- **Data:** Comment rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Comment model behavior (unit tests).
  - [ ] Comment model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1195 Comment release

- **Parent / sub-features:** Exam rules: Answer review comments.
- **What it does:** comments show to learners with the release rules.
- **Rules and edge cases:**
  1. Comments show after release only, tested.
  2. The learner sees their own comments only, tested.
  3. Review mode shows them in place (ARE-744), tested.
  4. Drafts never show, tested.
  5. Release is logged, tested.
- **Data:** Release flags.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Comment release behavior (unit tests).
  - [ ] Comment release display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1196 Comment bank

- **Parent / sub-features:** Exam rules: Answer review comments.
- **What it does:** teachers reuse their own short comments.
- **Rules and edge cases:**
  1. The bank is per teacher, tested.
  2. Items are plain text, tested.
  3. Items insert then edit, tested.
  4. No learner data is stored in the bank, tested.
  5. Delete is one action, tested.
- **Data:** Bank rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Comment bank behavior (unit tests).
  - [ ] Comment bank display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1197 Comment accessibility

- **Parent / sub-features:** Exam rules: Answer review comments.
- **What it does:** comments work with every input method.
- **Rules and edge cases:**
  1. Labelled field, tested.
  2. Keyboard use is complete, tested.
  3. Screen readers hear the author and date, tested.
  4. Direction follows each comment's language, tested.
  5. Large text works, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Comment accessibility behavior (unit tests).
  - [ ] Comment accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1198 Comment substitutes

- **Parent / sub-features:** Exam rules: Answer review comments.
- **What it does:** substitute roles handle comments within scope (ARE-846).
- **Rules and edge cases:**
  1. Scope follows the substitute role, tested.
  2. Comments show the author role, tested.
  3. Changes are logged, tested.
  4. No access beyond the scope, tested.
  5. The log is readable as a table, tested.
- **Data:** Scope rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Comment substitutes behavior (unit tests).
  - [ ] Comment substitutes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1199 Comments export

- **Parent / sub-features:** Exam rules: Answer review comments.
- **What it does:** teachers export their own comments.
- **Rules and edge cases:**
  1. Export covers the teacher's own comments, tested.
  2. Learner names appear only if the teacher chooses, tested.
  3. The file names the exam and date, tested.
  4. Export is logged, tested.
  5. Large exports run in the background, tested.
- **Data:** Export jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Comments export behavior (unit tests).
  - [ ] Comments export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
