# 24.130 Exam results score distribution depth (detailed entries)

Header: repo checked at commit 933b7de. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-888+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-888 Distribution chart

- **Parent / sub-features:** Exam rules: Score distribution.
- **What it does:** teachers see how scores spread across bands.
- **Rules and edge cases:**
  1. Bands default to ten equal bands; the teacher can change them, tested.
  2. Small groups hide the chart to protect learners, with a threshold of five [unverified], tested.
  3. The chart has a table alternative, tested.
  4. No learner names appear, tested.
  5. The chart uses locale digits per the numeral setting, tested.
- **Data:** Band counts.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Distribution chart behavior (unit tests).
  - [ ] Distribution chart display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-889 Distribution median and spread

- **Parent / sub-features:** Exam rules: Score distribution.
- **What it does:** the view shows median, mean and range.
- **Rules and edge cases:**
  1. Definitions show on hover and in help, tested.
  2. Values hide below the group threshold, tested.
  3. Rounding follows one fixed rule, tested.
  4. Absent learners are excluded and counted separately, tested.
  5. Values export with the chart, tested.
- **Data:** Computed stats.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Distribution median and spread behavior (unit tests).
  - [ ] Distribution median and spread display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-890 Distribution by question

- **Parent / sub-features:** Exam rules: Score distribution.
- **What it does:** the view shows per question correct rates.
- **Rules and edge cases:**
  1. Rates hide below the group threshold, tested.
  2. Questions order as in the exam, tested.
  3. Versions are marked where changed (ARE-378), tested.
  4. Weak topics link to practice (ARE-316) as a suggestion, tested.
  5. The table is keyboard navigable, tested.
- **Data:** Per question rates.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Distribution by question behavior (unit tests).
  - [ ] Distribution by question display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-891 Distribution compare to earlier sitting

- **Parent / sub-features:** Exam rules: Score distribution.
- **What it does:** the teacher compares with an earlier sitting of the same exam.
- **Rules and edge cases:**
  1. Only the same exam in the same workspace can be compared, tested.
  2. Comparison is a teacher choice, off by default, tested.
  3. Changed versions show a notice, tested.
  4. No cross-workspace data is used (ARE-585), tested.
  5. The comparison hides below the group threshold, tested.
- **Data:** Aggregates only.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Distribution compare to earlier sitting behavior (unit tests).
  - [ ] Distribution compare to earlier sitting display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-892 Distribution sharing

- **Parent / sub-features:** Exam rules: Score distribution.
- **What it does:** the teacher can share the distribution without individual data.
- **Rules and edge cases:**
  1. Sharing is a deliberate action with a named audience, tested.
  2. Shared views carry aggregates only, tested.
  3. Shares expire after a set time, tested.
  4. Shares can be revoked, tested.
  5. Learners see their own score against the band only if the teacher allows, tested.
- **Data:** Share records.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Distribution sharing behavior (unit tests).
  - [ ] Distribution sharing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-893 Distribution export

- **Parent / sub-features:** Exam rules: Score distribution.
- **What it does:** the teacher exports the distribution as aggregates.
- **Rules and edge cases:**
  1. Files hold bands and stats only, tested.
  2. Small groups are omitted, tested.
  3. Files carry the group threshold note, tested.
  4. Export is logged, tested.
  5. The table form is the default, tested.
- **Data:** Export jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Distribution export behavior (unit tests).
  - [ ] Distribution export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
