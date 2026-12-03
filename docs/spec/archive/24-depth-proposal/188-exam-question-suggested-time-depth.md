# 24.188 Exam question suggested time depth (detailed entries)

Header: repo checked at commit eee9603. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1236+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1236 Suggested time model

- **Parent / sub-features:** Exam rules: Suggested time.
- **What it does:** authors give a suggested time per question.
- **Rules and edge cases:**
  1. The value is optional, tested.
  2. It is advice, not a limit, tested.
  3. It versions with the question (ARE-378), tested.
  4. The editor outline (ARE-419) shows the total, tested.
  5. The total is compared with the exam length as text, tested.
- **Data:** Time values.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Suggested time model behavior (unit tests).
  - [ ] Suggested time model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1237 Suggested time display

- **Parent / sub-features:** Exam rules: Suggested time.
- **What it does:** learners can see the advice.
- **Rules and edge cases:**
  1. It shows only if the teacher turns it on, tested.
  2. It is text, not a timer, tested.
  3. Digits follow the numeral setting, tested.
  4. Section totals show too, tested.
  5. It can be hidden by the learner, tested.
- **Data:** Display rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Suggested time display behavior (unit tests).
  - [ ] Suggested time display display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1238 Suggested time and accommodations

- **Parent / sub-features:** Exam rules: Suggested time.
- **What it does:** advice scales with extra time.
- **Rules and edge cases:**
  1. Scaling follows the accommodation (ARE-452), tested.
  2. Only the learner's own scale shows, tested.
  3. ARE-320 rules apply, tested.
  4. No reasons are shown, tested.
  5. Preview with accommodations is available (ARE-1081), tested.
- **Data:** Scale rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Suggested time and accommodations behavior (unit tests).
  - [ ] Suggested time and accommodations display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1239 Suggested time and review

- **Parent / sub-features:** Exam rules: Suggested time.
- **What it does:** review compares time used with advice (ARE-744).
- **Rules and edge cases:**
  1. The view is private to the learner, tested.
  2. Wording is plain and encouraging, tested.
  3. It never grades, tested.
  4. Teachers see aggregates only, tested.
  5. Aggregates hide below five [unverified], tested.
- **Data:** Review rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Suggested time and review behavior (unit tests).
  - [ ] Suggested time and review display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1240 Accessibility

- **Parent / sub-features:** Exam rules: Suggested time.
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

### ARE-1241 Export and import

- **Parent / sub-features:** Exam rules: Suggested time.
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
