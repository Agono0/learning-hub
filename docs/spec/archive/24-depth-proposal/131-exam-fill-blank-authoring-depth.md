# 24.131 Exam question fill-in-the-blank authoring depth (detailed entries)

Header: repo checked at commit e533e4e. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-894+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-894 Blank question model

- **Parent / sub-features:** Exam rules: Fill in the blank.
- **What it does:** fill-in questions hold text with blanks and accepted answers per blank.
- **Rules and edge cases:**
  1. One to six blanks per question, tested.
  2. Each blank lists accepted answers, tested.
  3. The model versions with the question (ARE-378), tested.
  4. The editor renders text in reading order, RTL-aware, tested.
  5. The editor outline (ARE-419) shows the blank count, tested.
- **Data:** Blank configs per version.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Blank question model behavior (unit tests).
  - [ ] Blank question model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-895 Accepted answer rules

- **Parent / sub-features:** Exam rules: Fill in the blank.
- **What it does:** matching is exact by default with author options.
- **Rules and edge cases:**
  1. Case and spacing options are set per blank, tested.
  2. Arabic letter-form variants match only where the author allows, a proposal [unverified], tested.
  3. Numerals in either digit set match when the author allows, tested.
  4. Rules show to the author as examples, tested.
  5. Rules never change after attempts exist without a new version, tested.
- **Data:** Match options.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Accepted answer rules behavior (unit tests).
  - [ ] Accepted answer rules display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-896 Blank partial credit

- **Parent / sub-features:** Exam rules: Fill in the blank.
- **What it does:** credit is per blank.
- **Rules and edge cases:**
  1. Each blank counts equally by default, tested.
  2. The author can choose all-or-nothing, tested.
  3. The score line shows blanks right out of total, tested.
  4. Rules show before the attempt, tested.
  5. Review (ARE-744) shows each blank, tested.
- **Data:** Scoring config.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Blank partial credit behavior (unit tests).
  - [ ] Blank partial credit display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-897 Blank input and accessibility

- **Parent / sub-features:** Exam rules: Fill in the blank.
- **What it does:** blanks work by keyboard and screen reader.
- **Rules and edge cases:**
  1. Tab moves between blanks, tested.
  2. Each blank has a spoken label with its number, tested.
  3. Input width does not hint the answer length, tested.
  4. Time extensions apply as in other types, tested.
  5. Paste is allowed unless the exam rules block it, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Blank input and accessibility behavior (unit tests).
  - [ ] Blank input and accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-898 Blank answer review

- **Parent / sub-features:** Exam rules: Fill in the blank.
- **What it does:** review shows accepted answers after release.
- **Rules and edge cases:**
  1. Accepted answers show only when the teacher releases them, tested.
  2. Wrong blanks are marked per blank, tested.
  3. Free text shows as typed, tested.
  4. Review respects role limits, tested.
  5. No answers show in notifications, tested.
- **Data:** Release flags.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Blank answer review behavior (unit tests).
  - [ ] Blank answer review display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-899 Blank import and export

- **Parent / sub-features:** Exam rules: Fill in the blank.
- **What it does:** fill-in questions move through import and export.
- **Rules and edge cases:**
  1. Blanks export in order with answers, tested.
  2. Import checks blank counts, tested.
  3. Bad rows are listed, not dropped, tested.
  4. Round trip keeps the order, tested.
  5. Exports hold no learner data, tested.
- **Data:** Format entries.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Blank import and export behavior (unit tests).
  - [ ] Blank import and export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
