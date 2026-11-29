# 24.169 Exam results common mistakes depth (detailed entries)

Header: repo checked at commit cb770ae. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1122+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1122 Common mistakes summary

- **Parent / sub-features:** Exam rules: Common mistakes.
- **What it does:** teachers see the most common wrong answers per question.
- **Rules and edge cases:**
  1. Shown after a minimum number of attempts of five [unverified], tested.
  2. Values hide below the threshold, tested.
  3. Wrong answers show as text or choice labels, tested.
  4. No learner names appear, tested.
  5. The table form is available, tested.
- **Data:** Aggregates.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Common mistakes summary behavior (unit tests).
  - [ ] Common mistakes summary display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1123 Common mistakes for learners

- **Parent / sub-features:** Exam rules: Common mistakes.
- **What it does:** learners see a short note on typical errors after release.
- **Rules and edge cases:**
  1. The teacher chooses whether to show it, tested.
  2. Notes are written by the teacher, not generated, tested.
  3. Notes show with the question in review (ARE-744), tested.
  4. Notes never reveal other learners, tested.
  5. Learners can hide notes, tested.
- **Data:** Note rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Common mistakes for learners behavior (unit tests).
  - [ ] Common mistakes for learners display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1124 Common mistakes and practice

- **Parent / sub-features:** Exam rules: Common mistakes.
- **What it does:** a mistake can link to practice (ARE-316).
- **Rules and edge cases:**
  1. Links are optional for the teacher, tested.
  2. Links never grade, tested.
  3. No cross-workspace data (ARE-585), tested.
  4. Links follow tags, tested.
  5. Learners can hide links, tested.
- **Data:** Link rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Common mistakes and practice behavior (unit tests).
  - [ ] Common mistakes and practice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1125 Common mistakes and versions

- **Parent / sub-features:** Exam rules: Common mistakes.
- **What it does:** summaries note the version (ARE-378).
- **Rules and edge cases:**
  1. Version shows beside each summary, tested.
  2. Changed questions start a new summary, tested.
  3. Teachers can filter by version, tested.
  4. The editor outline (ARE-419) marks questions with strong patterns, tested.
  5. Summaries delete with the exam, tested.
- **Data:** Version links.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Common mistakes and versions behavior (unit tests).
  - [ ] Common mistakes and versions display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1126 Common mistakes accessibility

- **Parent / sub-features:** Exam rules: Common mistakes.
- **What it does:** the views work without color or charts.
- **Rules and edge cases:**
  1. Every chart has a table, tested.
  2. Keyboard use is complete, tested.
  3. Digits follow the numeral setting, tested.
  4. Print layout is readable, tested.
  5. Direction follows the locale, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Common mistakes accessibility behavior (unit tests).
  - [ ] Common mistakes accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1127 Common mistakes export

- **Parent / sub-features:** Exam rules: Common mistakes.
- **What it does:** teachers export mistake aggregates.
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
  - [ ] Common mistakes export behavior (unit tests).
  - [ ] Common mistakes export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
