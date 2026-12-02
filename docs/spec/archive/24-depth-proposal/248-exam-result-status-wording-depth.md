# 24.248 Exam result status wording depth (detailed entries)

Header: repo checked at commit 3dd521d. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1596+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1596 Wording model

- **Parent / sub-features:** Exam rules: Result status wording.
- **What it does:** result states use plain words the teacher can adjust.
- **Rules and edge cases:**
  1. Defaults follow the pass rule (ARE-005), tested.
  2. Wording is the teacher's own within limits, tested.
  3. Wording localizes, tested.
  4. It versions with the exam (ARE-378), tested.
  5. The editor outline (ARE-419) shows it, tested.
- **Data:** Wording values.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Wording model behavior (unit tests).
  - [ ] Wording model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1597 Wording tone

- **Parent / sub-features:** Exam rules: Result status wording.
- **What it does:** tone is encouraging and exact.
- **Rules and edge cases:**
  1. No harsh words by default, tested.
  2. Not yet passed is the default for below the pass mark, tested.
  3. Digits follow the numeral setting, tested.
  4. The learner sees the pass mark, tested.
  5. Direction follows the locale, tested.
- **Data:** Tone rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Wording tone behavior (unit tests).
  - [ ] Wording tone display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1598 Wording and release

- **Parent / sub-features:** Exam rules: Result status wording.
- **What it does:** wording shows after release (ARE-909).
- **Rules and edge cases:**
  1. Nothing shows early, tested.
  2. Release is logged, tested.
  3. Undo is one action until release, tested.
  4. Review shows the same wording (ARE-744), tested.
  5. Exports carry the wording, tested.
- **Data:** Release flags.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Wording and release behavior (unit tests).
  - [ ] Wording and release display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1599 Wording and print

- **Parent / sub-features:** Exam rules: Result status wording.
- **What it does:** slips and papers use the same wording (ARE-246).
- **Rules and edge cases:**
  1. Regional layout applies (ARE-155), tested.
  2. Text forms exist, tested.
  3. Prints are logged, tested.
  4. Practice wording stays distinct (ARE-765), tested.
  5. No ranking words, tested.
- **Data:** Print rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Wording and print behavior (unit tests).
  - [ ] Wording and print display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1600 Accessibility

- **Parent / sub-features:** Exam rules: Result status wording.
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

### ARE-1601 Export and import

- **Parent / sub-features:** Exam rules: Result status wording.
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
