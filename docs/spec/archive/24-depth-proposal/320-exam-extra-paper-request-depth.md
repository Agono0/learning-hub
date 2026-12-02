# 24.320 Exam extra paper request depth (detailed entries)

Header: repo checked at commit 6a024e7. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2028+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2028 Request model

- **Parent / sub-features:** Exam rules: Extra paper request.
- **What it does:** in paper sittings a learner can ask for more answer paper.
- **Rules and edge cases:**
  1. The invigilator logs the request, tested.
  2. The request is a count, not a reason, tested.
  3. Numbers on sheets stay linked to the candidate, tested.
  4. Log entries are staff only, tested.
  5. It versions with the exam (ARE-378), tested.
- **Data:** Request rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Request model behavior (unit tests).
  - [ ] Request model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2029 Sheets

- **Parent / sub-features:** Exam rules: Extra paper request.
- **What it does:** extra sheets follow the answer sheet rules (ARE-523).
- **Rules and edge cases:**
  1. Sheets carry the candidate number, tested.
  2. Reprints keep the version (ARE-525), tested.
  3. Print is logged (ARE-246), tested.
  4. A text form exists (ARE-527), tested.
  5. Tests cover each, tested.
- **Data:** Sheets rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Sheets behavior (unit tests).
  - [ ] Sheets display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2030 Marking

- **Parent / sub-features:** Exam rules: Extra paper request.
- **What it does:** markers see all sheets in order.
- **Rules and edge cases:**
  1. Sheet order is recorded, tested.
  2. Anonymous marking applies (ARE-361), tested.
  3. Marks entry follows the paper rules, tested.
  4. Keyboard workflow follows ARE-364, tested.
  5. Tests cover each, tested.
- **Data:** Marking rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Marking behavior (unit tests).
  - [ ] Marking display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2031 Time

- **Parent / sub-features:** Exam rules: Extra paper request.
- **What it does:** requests never change the timer.
- **Rules and edge cases:**
  1. Timer follows ARE-026, tested.
  2. Extra time follows ARE-320, tested.
  3. Pauses follow ARE-718, tested.
  4. No automatic penalty, tested.
  5. Tests cover each, tested.
- **Data:** Time rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Time behavior (unit tests).
  - [ ] Time display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2032 Accessibility

- **Parent / sub-features:** Exam rules: Extra paper request.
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

### ARE-2033 Export and import

- **Parent / sub-features:** Exam rules: Extra paper request.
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
