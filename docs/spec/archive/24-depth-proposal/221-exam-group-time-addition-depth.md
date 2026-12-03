# 24.221 Exam group time addition depth (detailed entries)

Header: repo checked at commit f242682. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1434+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1434 Addition model

- **Parent / sub-features:** Exam rules: Group time addition.
- **What it does:** a teacher can add minutes for the whole sitting.
- **Rules and edge cases:**
  1. Addition is a deliberate action, tested.
  2. The amount is entered as minutes, tested.
  3. Learners see a plain notice, tested.
  4. Addition applies to every attempt in the sitting, tested.
  5. Timer rules are in ARE-026, tested.
- **Data:** Addition rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Addition model behavior (unit tests).
  - [ ] Addition model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1435 Addition and accommodations

- **Parent / sub-features:** Exam rules: Group time addition.
- **What it does:** personal extra time stays on top (ARE-452).
- **Rules and edge cases:**
  1. Personal scaling applies to the new total, tested.
  2. ARE-320 rules apply, tested.
  3. No reasons are shown, tested.
  4. The new end time shows per learner, tested.
  5. Preview with accommodations is available (ARE-1081), tested.
- **Data:** Scale rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Addition and accommodations behavior (unit tests).
  - [ ] Addition and accommodations display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1436 Addition audit

- **Parent / sub-features:** Exam rules: Group time addition.
- **What it does:** additions are logged.
- **Rules and edge cases:**
  1. Who, when and how many minutes, tested.
  2. The log is readable as a table, tested.
  3. Additions cannot be silently reduced, tested.
  4. Exports state the addition, tested.
  5. Offline sittings sync the addition later, tested.
- **Data:** Audit rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Addition audit behavior (unit tests).
  - [ ] Addition audit display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1437 Addition notice

- **Parent / sub-features:** Exam rules: Group time addition.
- **What it does:** the notice is calm and clear.
- **Rules and edge cases:**
  1. Text is plain, tested.
  2. It is spoken once, tested.
  3. Digits follow the numeral setting, tested.
  4. Direction follows the locale, tested.
  5. Dismiss is one action, tested.
- **Data:** Notice rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Addition notice behavior (unit tests).
  - [ ] Addition notice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1438 Accessibility

- **Parent / sub-features:** Exam rules: Group time addition.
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

### ARE-1439 Export and import

- **Parent / sub-features:** Exam rules: Group time addition.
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
