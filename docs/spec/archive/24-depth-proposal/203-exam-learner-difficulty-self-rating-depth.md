# 24.203 Exam learner difficulty self-rating depth (detailed entries)

Header: repo checked at commit 344d1fc. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1326+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1326 Self-rating model

- **Parent / sub-features:** Exam rules: Difficulty self-rating.
- **What it does:** after release a learner can mark how hard a question felt.
- **Rules and edge cases:**
  1. The option is off unless the teacher turns it on, tested.
  2. Choices are easy, fair and hard, tested.
  3. Ratings are private to the learner by default, tested.
  4. Ratings version with the attempt, tested.
  5. The mark never changes scoring, tested.
- **Data:** Rating values.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Self-rating model behavior (unit tests).
  - [ ] Self-rating model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1327 Self-rating sharing

- **Parent / sub-features:** Exam rules: Difficulty self-rating.
- **What it does:** a learner may share ratings in aggregate.
- **Rules and edge cases:**
  1. Sharing is a deliberate action, tested.
  2. It can be taken back, tested.
  3. Teachers see aggregates only, tested.
  4. Aggregates hide below five [unverified], tested.
  5. Sharing is logged, tested.
- **Data:** Share flags.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Self-rating sharing behavior (unit tests).
  - [ ] Self-rating sharing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1328 Self-rating and practice

- **Parent / sub-features:** Exam rules: Difficulty self-rating.
- **What it does:** ratings can lead to practice (ARE-316).
- **Rules and edge cases:**
  1. Suggestions are optional, tested.
  2. The learner can hide them, tested.
  3. They never grade, tested.
  4. No cross-workspace data (ARE-585), tested.
  5. They follow the teacher's tags, tested.
- **Data:** Link rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Self-rating and practice behavior (unit tests).
  - [ ] Self-rating and practice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1329 Self-rating honesty

- **Parent / sub-features:** Exam rules: Difficulty self-rating.
- **What it does:** ratings are not difficulty labels.
- **Rules and edge cases:**
  1. Wording says it is the learner's own view, tested.
  2. It never relabels a question, tested.
  3. Teacher views state the sample size, tested.
  4. No ranking, tested.
  5. Text is plain, tested.
- **Data:** Wording rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Self-rating honesty behavior (unit tests).
  - [ ] Self-rating honesty display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1330 Accessibility

- **Parent / sub-features:** Exam rules: Difficulty self-rating.
- **What it does:** the feature works with every input method.
- **Rules and edge cases:**
  1. Labelled controls, tested.
  2. Keyboard use is complete, tested.
  3. Screen readers hear each state, tested.
  4. Time extensions apply as in other types, tested.
  5. Direction follows the locale, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Accessibility behavior (unit tests).
  - [ ] Accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1331 Export and import

- **Parent / sub-features:** Exam rules: Difficulty self-rating.
- **What it does:** the feature's settings travel through export and import.
- **Rules and edge cases:**
  1. Export holds settings only, tested.
  2. No learner data is included, tested.
  3. Import checks values, tested.
  4. Bad rows are listed, not dropped, tested.
  5. The file names the exam and date, tested.
- **Data:** Format entries.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Export and import behavior (unit tests).
  - [ ] Export and import display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
