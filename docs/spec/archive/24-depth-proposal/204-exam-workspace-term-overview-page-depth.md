# 24.204 Exam workspace term overview page depth (detailed entries)

Header: repo checked at commit 344d1fc. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1332+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1332 Overview content

- **Parent / sub-features:** Exam rules: Term overview.
- **What it does:** a page lists a teacher's exams for a term.
- **Rules and edge cases:**
  1. Content is exam names, dates and states, tested.
  2. Dates follow the chosen calendar, tested.
  3. Digits follow the numeral setting, tested.
  4. The page is private to the teacher, tested.
  5. Each item has a text form, tested.
- **Data:** Overview fields.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Overview content behavior (unit tests).
  - [ ] Overview content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1333 Overview filters

- **Parent / sub-features:** Exam rules: Term overview.
- **What it does:** teachers filter by class and state.
- **Rules and edge cases:**
  1. Filters are the teacher's own tags, tested.
  2. Filters persist per device, tested.
  3. Clear is one action, tested.
  4. Empty results say so, tested.
  5. Keyboard use is complete, tested.
- **Data:** Filter state.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Overview filters behavior (unit tests).
  - [ ] Overview filters display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1334 Overview and archive

- **Parent / sub-features:** Exam rules: Term overview.
- **What it does:** archived exams are separate (ARE-474).
- **Rules and edge cases:**
  1. Archived items are hidden by default, tested.
  2. A toggle shows them, tested.
  3. Counts are text, tested.
  4. Restore is one action, tested.
  5. Changes are logged, tested.
- **Data:** State rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Overview and archive behavior (unit tests).
  - [ ] Overview and archive display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1335 Overview print

- **Parent / sub-features:** Exam rules: Term overview.
- **What it does:** the page prints cleanly (ARE-246).
- **Rules and edge cases:**
  1. Print uses the regional layout (ARE-155), tested.
  2. A text form exists, tested.
  3. The page names the term and date, tested.
  4. Print is logged, tested.
  5. No chart is the only form, tested.
- **Data:** Print jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Overview print behavior (unit tests).
  - [ ] Overview print display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1336 Accessibility

- **Parent / sub-features:** Exam rules: Term overview.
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

### ARE-1337 Export and import

- **Parent / sub-features:** Exam rules: Term overview.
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
