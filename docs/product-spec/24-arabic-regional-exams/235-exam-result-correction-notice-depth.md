# 24.235 Exam result correction notice depth (detailed entries)

Header: repo checked at commit 6875932. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1518+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1518 Correction model

- **Parent / sub-features:** Exam rules: Result correction notice.
- **What it does:** if a released mark changes, the learner is told.
- **Rules and edge cases:**
  1. The notice names the question and the old and new marks, tested.
  2. The reason is the teacher's own note, tested.
  3. It follows the release rules (ARE-909), tested.
  4. A version is recorded (ARE-378), tested.
  5. Wording is plain, tested.
- **Data:** Correction rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Correction model behavior (unit tests).
  - [ ] Correction model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1519 Correction display

- **Parent / sub-features:** Exam rules: Result correction notice.
- **What it does:** review shows the change (ARE-744).
- **Rules and edge cases:**
  1. The old mark stays visible as history, tested.
  2. Digits follow the numeral setting, tested.
  3. Text forms exist, tested.
  4. Direction follows the locale, tested.
  5. No other learner appears, tested.
- **Data:** Display rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Correction display behavior (unit tests).
  - [ ] Correction display display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1520 Correction limits

- **Parent / sub-features:** Exam rules: Result correction notice.
- **What it does:** corrections are never silent.
- **Rules and edge cases:**
  1. No change without a notice, tested.
  2. Notices cannot be turned off for the learner, tested.
  3. Teachers can add a short message, tested.
  4. Changes are logged, tested.
  5. The log is readable as a table, tested.
- **Data:** Rule rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Correction limits behavior (unit tests).
  - [ ] Correction limits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1521 Correction and rounding

- **Parent / sub-features:** Exam rules: Result correction notice.
- **What it does:** totals follow the exam rounding rule (ARE-1017).
- **Rules and edge cases:**
  1. Raw and rounded totals show, tested.
  2. Band changes show as text (ARE-005), tested.
  3. Exports carry the change flag, tested.
  4. Regrades follow the regrade rules, tested.
  5. Tests cover each, tested.
- **Data:** Rounding rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Correction and rounding behavior (unit tests).
  - [ ] Correction and rounding display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1522 Accessibility

- **Parent / sub-features:** Exam rules: Result correction notice.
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

### ARE-1523 Export and import

- **Parent / sub-features:** Exam rules: Result correction notice.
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
