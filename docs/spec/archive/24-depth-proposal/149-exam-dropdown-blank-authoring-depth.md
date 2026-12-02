# 24.149 Exam question dropdown-blank authoring depth (detailed entries)

Header: repo checked at commit 4b77123. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1002+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1002 Dropdown blank model

- **Parent / sub-features:** Exam rules: Dropdown blank.
- **What it does:** a text with blanks, each filled by choosing from a list.
- **Rules and edge cases:**
  1. One to six blanks per question, tested.
  2. Each blank has two to six options and one correct, tested.
  3. The model versions with the question (ARE-378), tested.
  4. The editor outline (ARE-419) shows the blank count, tested.
  5. Text renders in reading order, RTL-aware, tested.
- **Data:** Blank configs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Dropdown blank model behavior (unit tests).
  - [ ] Dropdown blank model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1003 Dropdown option order

- **Parent / sub-features:** Exam rules: Dropdown blank.
- **What it does:** options order is fixed or shuffled per blank.
- **Rules and edge cases:**
  1. Fixed is the default, tested.
  2. Shuffle seed is stored with the attempt, tested.
  3. Review shows the learner's order, tested.
  4. Shuffle never changes the key, tested.
  5. Options never reveal the key by order, tested.
- **Data:** Seed per attempt.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Dropdown option order behavior (unit tests).
  - [ ] Dropdown option order display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1004 Dropdown scoring

- **Parent / sub-features:** Exam rules: Dropdown blank.
- **What it does:** credit is per blank.
- **Rules and edge cases:**
  1. Equal credit per blank by default, tested.
  2. All-or-nothing is optional, tested.
  3. The score line shows blanks right out of total, tested.
  4. The rule shows before the attempt, tested.
  5. Review (ARE-744) shows each blank, tested.
- **Data:** Scoring config.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Dropdown scoring behavior (unit tests).
  - [ ] Dropdown scoring display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1005 Dropdown accessibility

- **Parent / sub-features:** Exam rules: Dropdown blank.
- **What it does:** dropdowns work by keyboard and screen reader.
- **Rules and edge cases:**
  1. Native select behavior is kept, tested.
  2. Each blank has a spoken label with its number, tested.
  3. Long options wrap, tested.
  4. Time extensions apply as in other types, tested.
  5. Math in options follows ARE-326, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Dropdown accessibility behavior (unit tests).
  - [ ] Dropdown accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1006 Dropdown option editing

- **Parent / sub-features:** Exam rules: Dropdown blank.
- **What it does:** the editor makes options quick to enter.
- **Rules and edge cases:**
  1. One option per line paste, tested.
  2. Reorder by button or drag, tested.
  3. Duplicate options are flagged, tested.
  4. Empty options block saving, tested.
  5. The editor previews the learner view, tested.
- **Data:** Draft options.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Dropdown option editing behavior (unit tests).
  - [ ] Dropdown option editing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1007 Dropdown import and export

- **Parent / sub-features:** Exam rules: Dropdown blank.
- **What it does:** dropdown questions travel through import and export.
- **Rules and edge cases:**
  1. Blanks export with options and key, tested.
  2. Import checks option counts, tested.
  3. Bad rows are listed, not dropped, tested.
  4. Round trip keeps order, tested.
  5. Exports hold no learner data, tested.
- **Data:** Format entries.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Dropdown import and export behavior (unit tests).
  - [ ] Dropdown import and export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
