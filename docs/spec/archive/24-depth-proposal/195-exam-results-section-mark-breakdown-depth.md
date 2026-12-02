# 24.195 Exam results section mark breakdown depth (detailed entries)

Header: repo checked at commit 7b9de55. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1278+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1278 Breakdown content

- **Parent / sub-features:** Exam rules: Section breakdown.
- **What it does:** results show marks per section.
- **Rules and edge cases:**
  1. Each section shows marks and total, tested.
  2. Rounding follows the exam rule (ARE-1017), tested.
  3. Versions are noted (ARE-378), tested.
  4. Text forms exist for every figure, tested.
  5. Digits follow the numeral setting, tested.
- **Data:** Breakdown fields.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Breakdown content behavior (unit tests).
  - [ ] Breakdown content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1279 Breakdown release

- **Parent / sub-features:** Exam rules: Section breakdown.
- **What it does:** the breakdown follows the release rules (ARE-909).
- **Rules and edge cases:**
  1. It shows after release only, tested.
  2. The teacher can hide it, tested.
  3. Release is logged, tested.
  4. Undo is one action, tested.
  5. Notices follow the release settings, tested.
- **Data:** Release flags.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Breakdown release behavior (unit tests).
  - [ ] Breakdown release display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1280 Breakdown and practice

- **Parent / sub-features:** Exam rules: Section breakdown.
- **What it does:** weak sections can lead to practice (ARE-316).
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
  - [ ] Breakdown and practice behavior (unit tests).
  - [ ] Breakdown and practice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1281 Breakdown print

- **Parent / sub-features:** Exam rules: Section breakdown.
- **What it does:** the breakdown prints cleanly (ARE-246).
- **Rules and edge cases:**
  1. Print uses the regional layout (ARE-155), tested.
  2. A text form exists, tested.
  3. The page names the exam and date, tested.
  4. Print is logged, tested.
  5. No chart is the only form, tested.
- **Data:** Print jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Breakdown print behavior (unit tests).
  - [ ] Breakdown print display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1282 Accessibility

- **Parent / sub-features:** Exam rules: Section breakdown.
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

### ARE-1283 Export and import

- **Parent / sub-features:** Exam rules: Section breakdown.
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
