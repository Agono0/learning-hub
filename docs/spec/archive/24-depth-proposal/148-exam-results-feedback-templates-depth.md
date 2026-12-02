# 24.148 Exam results feedback templates depth (detailed entries)

Header: repo checked at commit 9d29467. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-996+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-996 Feedback template library

- **Parent / sub-features:** Exam rules: Feedback templates.
- **What it does:** teachers keep reusable feedback comments.
- **Rules and edge cases:**
  1. Templates are private to the teacher, tested.
  2. Templates have a title and text, tested.
  3. A cap of fifty templates per teacher, a proposal [unverified], tested.
  4. Templates are never sent automatically, tested.
  5. Deleting a template keeps comments already given, tested.
- **Data:** Template rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Feedback template library behavior (unit tests).
  - [ ] Feedback template library display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-997 Template use in grading

- **Parent / sub-features:** Exam rules: Feedback templates.
- **What it does:** a template inserts text into a comment.
- **Rules and edge cases:**
  1. Insert is one action, tested.
  2. The teacher can edit after inserting, tested.
  3. Placeholders for question number are optional, tested.
  4. No learner name is inserted unless the teacher adds it, tested.
  5. Review (ARE-744) shows the final text, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Template use in grading behavior (unit tests).
  - [ ] Template use in grading display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-998 Template sharing

- **Parent / sub-features:** Exam rules: Feedback templates.
- **What it does:** a teacher can share a template with co-teachers.
- **Rules and edge cases:**
  1. Sharing names the co-teachers, tested.
  2. Shared copies are independent, tested.
  3. Sharing can be revoked, tested.
  4. Substitutes (ARE-846) see only given ones, tested.
  5. No cross-workspace sharing (ARE-585), tested.
- **Data:** Share records.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Template sharing behavior (unit tests).
  - [ ] Template sharing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-999 Template language

- **Parent / sub-features:** Exam rules: Feedback templates.
- **What it does:** templates carry a language tag.
- **Rules and edge cases:**
  1. The tag is the teacher's choice, tested.
  2. Mixed-language templates are allowed, tested.
  3. The list filters by language, tested.
  4. Direction follows the text, tested.
  5. No automatic translation, tested.
- **Data:** Language tags.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Template language behavior (unit tests).
  - [ ] Template language display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1000 Template accessibility

- **Parent / sub-features:** Exam rules: Feedback templates.
- **What it does:** the library works with every input method.
- **Rules and edge cases:**
  1. Labelled fields, tested.
  2. Keyboard use is complete, tested.
  3. Search is available, tested.
  4. Drafts survive a refresh, tested.
  5. Direction follows the typed language, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Template accessibility behavior (unit tests).
  - [ ] Template accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1001 Template export

- **Parent / sub-features:** Exam rules: Feedback templates.
- **What it does:** teachers export their templates.
- **Rules and edge cases:**
  1. Export holds titles and text only, tested.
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
  - [ ] Template export behavior (unit tests).
  - [ ] Template export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
