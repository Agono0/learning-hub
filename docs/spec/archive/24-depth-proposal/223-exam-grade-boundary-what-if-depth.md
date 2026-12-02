# 24.223 Exam grade boundary what-if depth (detailed entries)

Header: repo checked at commit f242682. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1446+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1446 What-if model

- **Parent / sub-features:** Exam rules: Boundary what-if.
- **What it does:** a teacher previews how new boundaries change bands.
- **Rules and edge cases:**
  1. Preview never saves, tested.
  2. Bands follow the pass rule (ARE-005), tested.
  3. Counts per band show as text, tested.
  4. Small groups hide counts, tested.
  5. Digits follow the numeral setting, tested.
- **Data:** Preview state.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] What-if model behavior (unit tests).
  - [ ] What-if model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1447 What-if and release

- **Parent / sub-features:** Exam rules: Boundary what-if.
- **What it does:** previews are private until applied.
- **Rules and edge cases:**
  1. Applying creates a new version (ARE-378), tested.
  2. Release follows the release rules (ARE-909), tested.
  3. The change is logged, tested.
  4. Undo is one action until release, tested.
  5. No learner sees a preview, tested.
- **Data:** Apply rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] What-if and release behavior (unit tests).
  - [ ] What-if and release display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1448 What-if fairness

- **Parent / sub-features:** Exam rules: Boundary what-if.
- **What it does:** the view states its limits.
- **Rules and edge cases:**
  1. No individual names by default, tested.
  2. Wording says it is a preview, tested.
  3. No ranking, tested.
  4. Changes never apply by themselves, tested.
  5. Text is plain, tested.
- **Data:** Wording rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] What-if fairness behavior (unit tests).
  - [ ] What-if fairness display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1449 What-if print

- **Parent / sub-features:** Exam rules: Boundary what-if.
- **What it does:** the table prints for a marking meeting (ARE-246).
- **Rules and edge cases:**
  1. Regional layout applies (ARE-155), tested.
  2. A text form exists, tested.
  3. The page names the exam and date, tested.
  4. Print is logged, tested.
  5. No learner names unless chosen, tested.
- **Data:** Print jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] What-if print behavior (unit tests).
  - [ ] What-if print display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1450 Accessibility

- **Parent / sub-features:** Exam rules: Boundary what-if.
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

### ARE-1451 Export and import

- **Parent / sub-features:** Exam rules: Boundary what-if.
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
