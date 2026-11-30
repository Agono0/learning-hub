# 24.158 Exam question file-upload answer authoring depth (detailed entries)

Header: repo checked at commit 11828d1. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1056+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1056 File-upload question model

- **Parent / sub-features:** Exam rules: File upload answer.
- **What it does:** the learner answers by uploading a file, graded by hand.
- **Rules and edge cases:**
  1. The author sets allowed types and a size cap, tested.
  2. One to three files per answer, tested.
  3. The model versions with the question (ARE-378), tested.
  4. The editor outline (ARE-419) shows the limits, tested.
  5. Grading is always by hand, tested.
- **Data:** Upload config.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] File-upload question model behavior (unit tests).
  - [ ] File-upload question model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1057 Upload rules

- **Parent / sub-features:** Exam rules: File upload answer.
- **What it does:** uploads follow clear limits.
- **Rules and edge cases:**
  1. Allowed types are a short list the author picks, tested.
  2. Size caps are shown before the attempt, tested.
  3. Files are checked for type by content, not name, tested.
  4. Failed uploads say why, tested.
  5. A retry never costs exam time beyond the clock, tested.
- **Data:** Limit config.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Upload rules behavior (unit tests).
  - [ ] Upload rules display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1058 Upload review by teachers

- **Parent / sub-features:** Exam rules: File upload answer.
- **What it does:** teachers view uploads in the grading queue.
- **Rules and edge cases:**
  1. Files open in a safe viewer, tested.
  2. No file runs as code, tested.
  3. Marks and comments save per answer, tested.
  4. Blind grading hides learner names where on, tested.
  5. Review (ARE-744) shows the file name and marks, tested.
- **Data:** Grade rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Upload review by teachers behavior (unit tests).
  - [ ] Upload review by teachers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1059 Upload retention

- **Parent / sub-features:** Exam rules: File upload answer.
- **What it does:** files follow the retention rule.
- **Rules and edge cases:**
  1. Files delete with the sitting by the stated rule, tested.
  2. Learners can delete an upload before submit, tested.
  3. Deleted files are removed everywhere, tested.
  4. Exports hold only what the teacher chooses, tested.
  5. Retention shows to the learner, tested.
- **Data:** Retention rule.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Upload retention behavior (unit tests).
  - [ ] Upload retention display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1060 Upload accessibility

- **Parent / sub-features:** Exam rules: File upload answer.
- **What it does:** the upload control works with every input method.
- **Rules and edge cases:**
  1. Labelled control, tested.
  2. Keyboard use is complete, tested.
  3. Progress is spoken, tested.
  4. A paper or text alternative can be offered by the teacher, tested.
  5. Time extensions apply as in other types, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Upload accessibility behavior (unit tests).
  - [ ] Upload accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1061 File-upload import and export

- **Parent / sub-features:** Exam rules: File upload answer.
- **What it does:** file-upload questions travel through import and export.
- **Rules and edge cases:**
  1. Limits export with the prompt, tested.
  2. Import checks type and size lists, tested.
  3. Bad rows are listed, not dropped, tested.
  4. Round trip keeps order, tested.
  5. Exports hold no learner files, tested.
- **Data:** Format entries.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] File-upload import and export behavior (unit tests).
  - [ ] File-upload import and export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
