# 24.157 Exam results regrade request depth (detailed entries)

Header: repo checked at commit ab32b18. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1050+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1050 Regrade request

- **Parent / sub-features:** Exam rules: Regrade request.
- **What it does:** a learner asks for a question to be looked at again.
- **Rules and edge cases:**
  1. The request names a question and a reason, tested.
  2. Only released results can be asked about, tested.
  3. The teacher can accept, decline or ask for more, tested.
  4. Requests are private to the learner and teacher, tested.
  5. No automatic regrade happens, tested.
- **Data:** Request rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Regrade request behavior (unit tests).
  - [ ] Regrade request display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1051 Regrade decision

- **Parent / sub-features:** Exam rules: Regrade request.
- **What it does:** the teacher decides and the learner is told plainly.
- **Rules and edge cases:**
  1. Accept changes marks only by the teacher's own action, tested.
  2. Decline carries an optional reason, tested.
  3. Decisions are logged, tested.
  4. Notices carry no scores, tested.
  5. The learner can withdraw before a decision, tested.
- **Data:** Decision log.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Regrade decision behavior (unit tests).
  - [ ] Regrade decision display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1052 Regrade and versions

- **Parent / sub-features:** Exam rules: Regrade request.
- **What it does:** a decision can note the exam version (ARE-378).
- **Rules and edge cases:**
  1. The version shows in the request, tested.
  2. Changed marks keep the old value in history, tested.
  3. History is visible to the teacher, tested.
  4. The learner sees the new mark and the note, tested.
  5. Review (ARE-744) shows the update, tested.
- **Data:** Version links.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Regrade and versions behavior (unit tests).
  - [ ] Regrade and versions display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1053 Regrade limits

- **Parent / sub-features:** Exam rules: Regrade request.
- **What it does:** the teacher can limit requests.
- **Rules and edge cases:**
  1. A limit per learner per exam can be set, tested.
  2. The limit shows before a request, tested.
  3. Reaching it disables the request with a clear message, tested.
  4. Exceptions are the teacher's choice, tested.
  5. Limits are logged, tested.
- **Data:** Limit config.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Regrade limits behavior (unit tests).
  - [ ] Regrade limits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1054 Regrade accessibility

- **Parent / sub-features:** Exam rules: Regrade request.
- **What it does:** the request form works with every input method.
- **Rules and edge cases:**
  1. Labelled fields, tested.
  2. Draft survives a refresh, tested.
  3. Keyboard use is complete, tested.
  4. Direction follows the typed language, tested.
  5. Status is shown in text, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Regrade accessibility behavior (unit tests).
  - [ ] Regrade accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1055 Regrade request export

- **Parent / sub-features:** Exam rules: Regrade request.
- **What it does:** teachers export their regrade decisions.
- **Rules and edge cases:**
  1. Export holds exam, question and decision only, tested.
  2. No scores are included, tested.
  3. The file names the workspace and date, tested.
  4. Export is logged, tested.
  5. The table form is the default, tested.
- **Data:** Export jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Regrade request export behavior (unit tests).
  - [ ] Regrade request export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
