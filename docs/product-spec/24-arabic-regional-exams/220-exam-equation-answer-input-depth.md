# 24.220 Exam equation answer input depth (detailed entries)

Header: repo checked at commit f242682. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1428+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1428 Input model

- **Parent / sub-features:** Exam rules: Equation input.
- **What it does:** learners can type a simple expression or equation as an answer.
- **Rules and edge cases:**
  1. Input uses plain text with a small set of symbols, tested.
  2. A preview shows the typed form, tested.
  3. Arabic and Latin letters are both allowed, tested.
  4. The model versions with the question (ARE-378), tested.
  5. Rules are proposals [unverified], tested.
- **Data:** Input rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Input model behavior (unit tests).
  - [ ] Input model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1429 Input checking

- **Parent / sub-features:** Exam rules: Equation input.
- **What it does:** answers are compared by rule, not by looks.
- **Rules and edge cases:**
  1. Equivalent forms the teacher lists are accepted, tested.
  2. Spaces are ignored, tested.
  3. Digits in either set are read, tested.
  4. Unknown forms go to manual review, tested.
  5. The rule shows to the author, tested.
- **Data:** Match rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Input checking behavior (unit tests).
  - [ ] Input checking display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1430 Input accessibility

- **Parent / sub-features:** Exam rules: Equation input.
- **What it does:** accessible alternatives exist (ARE-326).
- **Rules and edge cases:**
  1. Spoken form of the expression, tested.
  2. A plain-text entry mode, tested.
  3. Keyboard use is complete, tested.
  4. Large text works, tested.
  5. Time extensions apply (ARE-320), tested.
- **Data:** Access rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Input accessibility behavior (unit tests).
  - [ ] Input accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1431 Input direction

- **Parent / sub-features:** Exam rules: Equation input.
- **What it does:** mixed direction expressions keep their order.
- **Rules and edge cases:**
  1. Expressions display left to right inside Arabic text, tested.
  2. Isolation marks are used, tested.
  3. Copy keeps the order, tested.
  4. Review shows the same order (ARE-744), tested.
  5. Tests cover each, tested.
- **Data:** Direction rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Input direction behavior (unit tests).
  - [ ] Input direction display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1432 Accessibility

- **Parent / sub-features:** Exam rules: Equation input.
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

### ARE-1433 Export and import

- **Parent / sub-features:** Exam rules: Equation input.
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
