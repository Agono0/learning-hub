# 24.214 Exam marker question allocation depth (detailed entries)

Header: repo checked at commit 65d4bb8. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1392+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1392 Allocation model

- **Parent / sub-features:** Exam rules: Marker allocation.
- **What it does:** a team splits marking by question.
- **Rules and edge cases:**
  1. Each question has one marker per round, tested.
  2. Allocation is the lead teacher's choice, tested.
  3. Allocation shows to the team, tested.
  4. Changes keep a history, tested.
  5. Versions are noted (ARE-378), tested.
- **Data:** Allocation rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Allocation model behavior (unit tests).
  - [ ] Allocation model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1393 Allocation and fairness

- **Parent / sub-features:** Exam rules: Marker allocation.
- **What it does:** allocation never changes marks.
- **Rules and edge cases:**
  1. Marker names are not shown to learners, tested.
  2. Second marking is separate (ARE-363), tested.
  3. No automatic reallocation, tested.
  4. Changes are logged, tested.
  5. The log is readable as a table, tested.
- **Data:** Fairness rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Allocation and fairness behavior (unit tests).
  - [ ] Allocation and fairness display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1394 Allocation and substitutes

- **Parent / sub-features:** Exam rules: Marker allocation.
- **What it does:** substitutes take over within scope (ARE-846).
- **Rules and edge cases:**
  1. Handover is one action, tested.
  2. Scope is shown, tested.
  3. Changes are logged, tested.
  4. Open items stay open, tested.
  5. No access beyond the scope, tested.
- **Data:** Scope rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Allocation and substitutes behavior (unit tests).
  - [ ] Allocation and substitutes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1395 Allocation display

- **Parent / sub-features:** Exam rules: Marker allocation.
- **What it does:** teachers see their own list.
- **Rules and edge cases:**
  1. The list shows questions and counts, tested.
  2. Digits follow the numeral setting, tested.
  3. The table form is the default, tested.
  4. Direction follows the locale, tested.
  5. No ranking, tested.
- **Data:** Display rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Allocation display behavior (unit tests).
  - [ ] Allocation display display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1396 Accessibility

- **Parent / sub-features:** Exam rules: Marker allocation.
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

### ARE-1397 Export and import

- **Parent / sub-features:** Exam rules: Marker allocation.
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
