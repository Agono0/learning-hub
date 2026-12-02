# 24.207 Exam results learner mark slip depth (detailed entries)

Header: repo checked at commit 344d1fc. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1350+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1350 Slip content

- **Parent / sub-features:** Exam rules: Mark slip.
- **What it does:** a learner can print or save a one-page mark slip.
- **Rules and edge cases:**
  1. Content is exam name, date, marks and band, tested.
  2. Bands follow the pass rule (ARE-005), tested.
  3. Rounding follows the exam rule (ARE-1017), tested.
  4. Versions are noted (ARE-378), tested.
  5. Each figure has a text form, tested.
- **Data:** Slip fields.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Slip content behavior (unit tests).
  - [ ] Slip content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1351 Slip release

- **Parent / sub-features:** Exam rules: Mark slip.
- **What it does:** slips follow the release rules (ARE-909).
- **Rules and edge cases:**
  1. Slips show after release only, tested.
  2. The teacher can turn them off, tested.
  3. Release is logged, tested.
  4. Undo is one action, tested.
  5. Notices follow the release settings, tested.
- **Data:** Release flags.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Slip release behavior (unit tests).
  - [ ] Slip release display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1352 Slip layout

- **Parent / sub-features:** Exam rules: Mark slip.
- **What it does:** slips print in the regional layout (ARE-155).
- **Rules and edge cases:**
  1. Arabic and English can print side by side, tested.
  2. Direction is set per block, tested.
  3. Digits follow the numeral setting, tested.
  4. Fonts embed in files, tested.
  5. Preview shows both, tested.
- **Data:** Layout rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Slip layout behavior (unit tests).
  - [ ] Slip layout display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1353 Slip privacy

- **Parent / sub-features:** Exam rules: Mark slip.
- **What it does:** a slip holds only the learner's own data.
- **Rules and edge cases:**
  1. No other learner appears, tested.
  2. No ranking, tested.
  3. The file names the exam and date, tested.
  4. Saving is local, tested.
  5. Sharing is the learner's own action, tested.
- **Data:** Privacy rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Slip privacy behavior (unit tests).
  - [ ] Slip privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1354 Accessibility

- **Parent / sub-features:** Exam rules: Mark slip.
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

### ARE-1355 Export and import

- **Parent / sub-features:** Exam rules: Mark slip.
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
