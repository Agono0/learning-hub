# 24.199 Exam results tag mark breakdown depth (detailed entries)

Header: repo checked at commit 7b9de55. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1302+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1302 Tag breakdown content

- **Parent / sub-features:** Exam rules: Tag breakdown.
- **What it does:** results show marks per teacher tag.
- **Rules and edge cases:**
  1. Tags are the teacher's own, tested.
  2. Each tag shows marks and total, tested.
  3. Untagged questions show as untagged, tested.
  4. Versions are noted (ARE-378), tested.
  5. Text forms exist for every figure, tested.
- **Data:** Breakdown fields.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Tag breakdown content behavior (unit tests).
  - [ ] Tag breakdown content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1303 Tag breakdown for learners

- **Parent / sub-features:** Exam rules: Tag breakdown.
- **What it does:** learners see their own tags after release (ARE-909).
- **Rules and edge cases:**
  1. It shows after release only, tested.
  2. The teacher can hide it, tested.
  3. No other learner data appears, tested.
  4. Wording is plain and encouraging, tested.
  5. Digits follow the numeral setting, tested.
- **Data:** Release flags.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Tag breakdown for learners behavior (unit tests).
  - [ ] Tag breakdown for learners display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1304 Tag breakdown for teachers

- **Parent / sub-features:** Exam rules: Tag breakdown.
- **What it does:** teachers see aggregates.
- **Rules and edge cases:**
  1. Aggregates hide below a threshold of five [unverified], tested.
  2. No learner names appear by default, tested.
  3. Drill-down is deliberate and logged, tested.
  4. No ranking, tested.
  5. Exports follow the same limits, tested.
- **Data:** Aggregates.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Tag breakdown for teachers behavior (unit tests).
  - [ ] Tag breakdown for teachers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1305 Tag breakdown and practice

- **Parent / sub-features:** Exam rules: Tag breakdown.
- **What it does:** tags can lead to practice (ARE-316).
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
  - [ ] Tag breakdown and practice behavior (unit tests).
  - [ ] Tag breakdown and practice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1306 Accessibility

- **Parent / sub-features:** Exam rules: Tag breakdown.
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

### ARE-1307 Export and import

- **Parent / sub-features:** Exam rules: Tag breakdown.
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
