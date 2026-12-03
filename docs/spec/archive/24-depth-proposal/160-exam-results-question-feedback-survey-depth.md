# 24.160 Exam results question feedback survey depth (detailed entries)

Header: repo checked at commit 11828d1. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1068+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1068 Learner question feedback

- **Parent / sub-features:** Exam rules: Question feedback.
- **What it does:** learners can rate a question as clear or unclear after results.
- **Rules and edge cases:**
  1. The feature is optional per exam, tested.
  2. A rating is one tap, tested.
  3. A short comment is optional, tested.
  4. Feedback is private to teachers, tested.
  5. Feedback never changes marks, tested.
- **Data:** Feedback rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Learner question feedback behavior (unit tests).
  - [ ] Learner question feedback display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1069 Feedback visibility

- **Parent / sub-features:** Exam rules: Question feedback.
- **What it does:** teachers see feedback in aggregate by default.
- **Rules and edge cases:**
  1. Aggregates hide below a threshold of five [unverified], tested.
  2. Comments show without names by default, tested.
  3. Names show only if the learner agrees, tested.
  4. Exports follow the same limits, tested.
  5. The table form is available, tested.
- **Data:** Aggregates.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Feedback visibility behavior (unit tests).
  - [ ] Feedback visibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1070 Feedback and versions

- **Parent / sub-features:** Exam rules: Question feedback.
- **What it does:** feedback ties to the version the learner saw (ARE-378).
- **Rules and edge cases:**
  1. Version shows beside each rating, tested.
  2. Feedback on old versions stays with them, tested.
  3. Teachers can filter by version, tested.
  4. The editor outline (ARE-419) marks questions with many unclear ratings, tested.
  5. Marks are never changed by feedback, tested.
- **Data:** Version links.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Feedback and versions behavior (unit tests).
  - [ ] Feedback and versions display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1071 Feedback limits

- **Parent / sub-features:** Exam rules: Question feedback.
- **What it does:** the teacher can close feedback.
- **Rules and edge cases:**
  1. A close date can be set, tested.
  2. Closing is announced to learners plainly, tested.
  3. Late feedback is refused with a message, tested.
  4. Closed feedback stays readable to teachers, tested.
  5. Limits are logged, tested.
- **Data:** Limit config.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Feedback limits behavior (unit tests).
  - [ ] Feedback limits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1072 Feedback accessibility

- **Parent / sub-features:** Exam rules: Question feedback.
- **What it does:** the form works with every input method.
- **Rules and edge cases:**
  1. Labelled controls, tested.
  2. Keyboard use is complete, tested.
  3. Ratings have text names, tested.
  4. Drafts survive a refresh, tested.
  5. Direction follows the typed language, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Feedback accessibility behavior (unit tests).
  - [ ] Feedback accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1073 Question feedback export

- **Parent / sub-features:** Exam rules: Question feedback.
- **What it does:** teachers export feedback aggregates.
- **Rules and edge cases:**
  1. Export holds aggregates by default, tested.
  2. Small groups are omitted, tested.
  3. Files carry the threshold note, tested.
  4. Export is logged, tested.
  5. The table form is the default, tested.
- **Data:** Export jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Question feedback export behavior (unit tests).
  - [ ] Question feedback export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
