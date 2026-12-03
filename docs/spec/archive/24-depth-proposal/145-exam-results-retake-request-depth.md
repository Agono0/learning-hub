# 24.145 Exam results retake request depth (detailed entries)

Header: repo checked at commit 2b62fde. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-978+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-978 Retake request

- **Parent / sub-features:** Exam rules: Retake request.
- **What it does:** a learner asks the teacher for a retake.
- **Rules and edge cases:**
  1. The request is a short message with a reason, tested.
  2. Only released results can be asked about, tested.
  3. The teacher can accept, decline or ask for more, tested.
  4. Requests are private to the learner and teacher, tested.
  5. No automatic retake is created, tested.
- **Data:** Request rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Retake request behavior (unit tests).
  - [ ] Retake request display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-979 Retake decision

- **Parent / sub-features:** Exam rules: Retake request.
- **What it does:** the teacher decides and the learner is told plainly.
- **Rules and edge cases:**
  1. Accept opens a new sitting by the teacher's own action, tested.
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
  - [ ] Retake decision behavior (unit tests).
  - [ ] Retake decision display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-980 Retake and versions

- **Parent / sub-features:** Exam rules: Retake request.
- **What it does:** a retake can use another version (ARE-378).
- **Rules and edge cases:**
  1. The teacher picks the version, tested.
  2. Scores keep both sittings, tested.
  3. Which score counts is the teacher's rule, tested.
  4. The rule shows to the learner, tested.
  5. Review (ARE-744) opens per sitting, tested.
- **Data:** Version links.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Retake and versions behavior (unit tests).
  - [ ] Retake and versions display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-981 Retake limits

- **Parent / sub-features:** Exam rules: Retake request.
- **What it does:** the teacher can limit requests.
- **Rules and edge cases:**
  1. A limit per exam can be set, tested.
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
  - [ ] Retake limits behavior (unit tests).
  - [ ] Retake limits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-982 Retake accessibility

- **Parent / sub-features:** Exam rules: Retake request.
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
  - [ ] Retake accessibility behavior (unit tests).
  - [ ] Retake accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-983 Retake request export

- **Parent / sub-features:** Exam rules: Retake request.
- **What it does:** teachers export their retake decisions.
- **Rules and edge cases:**
  1. Export holds exam, status and decision only, tested.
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
  - [ ] Retake request export behavior (unit tests).
  - [ ] Retake request export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
