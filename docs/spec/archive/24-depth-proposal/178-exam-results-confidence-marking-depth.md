# 24.178 Exam results confidence marking depth (detailed entries)

Header: repo checked at commit 9708152. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1176+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1176 Confidence option

- **Parent / sub-features:** Exam rules: Confidence marking.
- **What it does:** a learner can mark how sure they are of an answer.
- **Rules and edge cases:**
  1. The option is off unless the teacher turns it on, tested.
  2. Choices are sure, unsure and guessing, tested.
  3. The mark never changes scoring unless the teacher sets a rule, tested.
  4. The rule shows before the attempt, tested.
  5. The mark is stored with the answer, tested.
- **Data:** Confidence values.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Confidence option behavior (unit tests).
  - [ ] Confidence option display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1177 Confidence in review

- **Parent / sub-features:** Exam rules: Confidence marking.
- **What it does:** review shows confidence beside the answer (ARE-744).
- **Rules and edge cases:**
  1. Confidence shows after release, tested.
  2. Learners see their own marks only, tested.
  3. The view groups sure-but-wrong answers, tested.
  4. Wording is plain and encouraging, tested.
  5. The table form is available, tested.
- **Data:** Display rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Confidence in review behavior (unit tests).
  - [ ] Confidence in review display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1178 Confidence for teachers

- **Parent / sub-features:** Exam rules: Confidence marking.
- **What it does:** teachers see aggregates.
- **Rules and edge cases:**
  1. Aggregates hide below a threshold of five [unverified], tested.
  2. No learner names appear by default, tested.
  3. Drill-down is deliberate and logged, tested.
  4. Exports follow the same limits, tested.
  5. No ranking, tested.
- **Data:** Aggregates.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Confidence for teachers behavior (unit tests).
  - [ ] Confidence for teachers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1179 Confidence and practice

- **Parent / sub-features:** Exam rules: Confidence marking.
- **What it does:** patterns can suggest practice (ARE-316).
- **Rules and edge cases:**
  1. Suggestions are optional, tested.
  2. Learners can hide them, tested.
  3. They never grade, tested.
  4. No cross-workspace data (ARE-585), tested.
  5. Suggestions follow the teacher's tags, tested.
- **Data:** Link rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Confidence and practice behavior (unit tests).
  - [ ] Confidence and practice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1180 Confidence accessibility

- **Parent / sub-features:** Exam rules: Confidence marking.
- **What it does:** the control works with every input method.
- **Rules and edge cases:**
  1. Labelled radio group, tested.
  2. Keyboard use is complete, tested.
  3. Choices have text names, tested.
  4. Time extensions apply as in other types, tested.
  5. Direction follows the locale, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Confidence accessibility behavior (unit tests).
  - [ ] Confidence accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1181 Confidence export

- **Parent / sub-features:** Exam rules: Confidence marking.
- **What it does:** teachers export confidence aggregates.
- **Rules and edge cases:**
  1. Export holds aggregates only, tested.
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
  - [ ] Confidence export behavior (unit tests).
  - [ ] Confidence export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
