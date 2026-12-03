# 24.234 Exam late added learner handling depth (detailed entries)

Header: repo checked at commit 6875932. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1512+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1512 Late add model

- **Parent / sub-features:** Exam rules: Late added learner.
- **What it does:** a teacher can add a learner after the sitting was scheduled.
- **Rules and edge cases:**
  1. The add is a deliberate action, tested.
  2. The learner gets the same exam version (ARE-378), tested.
  3. The change is logged, tested.
  4. No other learner is affected, tested.
  5. The roster shows the add date, tested.
- **Data:** Roster rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Late add model behavior (unit tests).
  - [ ] Late add model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1513 Late add and time

- **Parent / sub-features:** Exam rules: Late added learner.
- **What it does:** time rules are the teacher's choice.
- **Rules and edge cases:**
  1. Choices are the original window or a new window, tested.
  2. The choice shows to the learner, tested.
  3. Accommodations apply (ARE-452), tested.
  4. ARE-320 rules apply, tested.
  5. Preview with accommodations is available (ARE-1081), tested.
- **Data:** Time rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Late add and time behavior (unit tests).
  - [ ] Late add and time display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1514 Late add and offline

- **Parent / sub-features:** Exam rules: Late added learner.
- **What it does:** offline packs can be sent later.
- **Rules and edge cases:**
  1. A pack is made for the learner, tested.
  2. Version stays the same, tested.
  3. Events are logged, tested.
  4. No other pack changes, tested.
  5. Wording is plain, tested.
- **Data:** Pack rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Late add and offline behavior (unit tests).
  - [ ] Late add and offline display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1515 Late add and substitutes

- **Parent / sub-features:** Exam rules: Late added learner.
- **What it does:** substitutes add within scope (ARE-846).
- **Rules and edge cases:**
  1. Scope is shown, tested.
  2. Changes are logged, tested.
  3. No access beyond the scope, tested.
  4. The log is readable as a table, tested.
  5. Handover keeps the roster, tested.
- **Data:** Scope rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Late add and substitutes behavior (unit tests).
  - [ ] Late add and substitutes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1516 Accessibility

- **Parent / sub-features:** Exam rules: Late added learner.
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

### ARE-1517 Export and import

- **Parent / sub-features:** Exam rules: Late added learner.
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
