# 24.143 Exam question multiple-response authoring depth (detailed entries)

Header: repo checked at commit 2b62fde. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-966+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-966 Multiple-response model

- **Parent / sub-features:** Exam rules: Multiple response.
- **What it does:** a question with several choices and more than one correct.
- **Rules and edge cases:**
  1. Three to eight choices, tested.
  2. One or more correct choices, tested.
  3. The model versions with the question (ARE-378), tested.
  4. The editor outline (ARE-419) shows the correct count, tested.
  5. The editor renders choices in reading order, RTL-aware, tested.
- **Data:** Choices and key.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Multiple-response model behavior (unit tests).
  - [ ] Multiple-response model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-967 Multiple-response scoring

- **Parent / sub-features:** Exam rules: Multiple response.
- **What it does:** scoring has author modes.
- **Rules and edge cases:**
  1. All-or-nothing is the default, tested.
  2. Per-choice credit is optional, tested.
  3. Wrong picks may cost marks only if the author sets it, tested.
  4. The rule shows before the attempt, tested.
  5. Marks never go below zero for a question, tested.
- **Data:** Scoring config.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Multiple-response scoring behavior (unit tests).
  - [ ] Multiple-response scoring display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-968 Select-how-many hint

- **Parent / sub-features:** Exam rules: Multiple response.
- **What it does:** the learner can be told how many to pick.
- **Rules and edge cases:**
  1. The hint is optional, tested.
  2. The hint states the exact count or no count, tested.
  3. Picking more than the count is blocked only if the hint is on, tested.
  4. The hint is spoken to screen readers, tested.
  5. Review (ARE-744) shows the key, tested.
- **Data:** Hint flag.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Select-how-many hint behavior (unit tests).
  - [ ] Select-how-many hint display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-969 Choice shuffle

- **Parent / sub-features:** Exam rules: Multiple response.
- **What it does:** choices shuffle per attempt.
- **Rules and edge cases:**
  1. Shuffle is on by default, tested.
  2. The seed is stored with the attempt, tested.
  3. Fixed positions can be set for choices like all of the above, tested.
  4. Review shows the learner's order, tested.
  5. Shuffle never changes the key, tested.
- **Data:** Seed per attempt.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Choice shuffle behavior (unit tests).
  - [ ] Choice shuffle display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-970 Multiple-response accessibility

- **Parent / sub-features:** Exam rules: Multiple response.
- **What it does:** choices work by keyboard and screen reader.
- **Rules and edge cases:**
  1. Each choice is a labelled checkbox, tested.
  2. State is spoken, tested.
  3. Large touch targets, tested.
  4. Time extensions apply as in other types, tested.
  5. Math alternatives follow ARE-326, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Multiple-response accessibility behavior (unit tests).
  - [ ] Multiple-response accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-971 Multiple-response import and export

- **Parent / sub-features:** Exam rules: Multiple response.
- **What it does:** multiple-response questions travel through import and export.
- **Rules and edge cases:**
  1. Choices export with the key, tested.
  2. Import checks the correct count, tested.
  3. Bad rows are listed, not dropped, tested.
  4. Round trip keeps order, tested.
  5. Exports hold no learner data, tested.
- **Data:** Format entries.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Multiple-response import and export behavior (unit tests).
  - [ ] Multiple-response import and export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
