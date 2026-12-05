# 24.140 Exam question numeric-answer authoring depth (detailed entries)

Header: repo checked at commit 208f484. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-948+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-948 Numeric answer model

- **Parent / sub-features:** Exam rules: Numeric answer.
- **What it does:** a prompt with a number answer and an allowed tolerance.
- **Rules and edge cases:**
  1. The author sets a value and a tolerance, tested.
  2. Tolerance is absolute or percent, tested.
  3. The model versions with the question (ARE-378), tested.
  4. The editor outline (ARE-419) shows the value, tested.
  5. Units are optional text, tested.
- **Data:** Value, tolerance, unit.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Numeric answer model behavior (unit tests).
  - [ ] Numeric answer model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-949 Numeral input handling

- **Parent / sub-features:** Exam rules: Numeric answer.
- **What it does:** learners can type digits in either digit set.
- **Rules and edge cases:**
  1. Western and Eastern Arabic digits are both read, tested.
  2. Decimal and thousands marks are read by locale, a proposal [unverified], tested.
  3. Ambiguous input shows a confirm line, tested.
  4. Stored values are normalized, tested.
  5. Review shows what the learner typed, tested.
- **Data:** Normalized values.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Numeral input handling behavior (unit tests).
  - [ ] Numeral input handling display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-950 Numeric partial credit

- **Parent / sub-features:** Exam rules: Numeric answer.
- **What it does:** credit steps by closeness.
- **Rules and edge cases:**
  1. Full marks inside tolerance, tested.
  2. Optional partial marks in a wider band, tested.
  3. The band shows before the attempt, tested.
  4. Rounding follows one fixed rule, tested.
  5. Review (ARE-744) shows both values, tested.
- **Data:** Scoring config.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Numeric partial credit behavior (unit tests).
  - [ ] Numeric partial credit display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-951 Numeric units

- **Parent / sub-features:** Exam rules: Numeric answer.
- **What it does:** units can be required, optional or ignored.
- **Rules and edge cases:**
  1. Required units must match the accepted list, tested.
  2. Optional units never cost marks, tested.
  3. Ignored units are stripped, tested.
  4. Unit lists are per question, tested.
  5. Review shows the unit rule, tested.
- **Data:** Unit config.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Numeric units behavior (unit tests).
  - [ ] Numeric units display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-952 Numeric accessibility

- **Parent / sub-features:** Exam rules: Numeric answer.
- **What it does:** the answer box works by keyboard and screen reader.
- **Rules and edge cases:**
  1. Labelled field, tested.
  2. Number format hints are spoken, tested.
  3. Time extensions apply as in other types, tested.
  4. Draft survives a refresh, tested.
  5. Math alternatives follow ARE-326, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Numeric accessibility behavior (unit tests).
  - [ ] Numeric accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-953 Numeric import and export

- **Parent / sub-features:** Exam rules: Numeric answer.
- **What it does:** numeric questions travel through import and export.
- **Rules and edge cases:**
  1. Values export with tolerance and unit, tested.
  2. Import checks the number format, tested.
  3. Bad rows are listed, not dropped, tested.
  4. Round trip keeps order, tested.
  5. Exports hold no learner data, tested.
- **Data:** Format entries.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Numeric import and export behavior (unit tests).
  - [ ] Numeric import and export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
