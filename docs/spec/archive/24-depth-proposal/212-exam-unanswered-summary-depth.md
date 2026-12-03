# 24.212 Exam unanswered summary depth (detailed entries)

Header: repo checked at commit 65d4bb8. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1380+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1380 Summary content

- **Parent / sub-features:** Exam rules: Unanswered summary.
- **What it does:** before submit the learner sees which questions are unanswered or flagged.
- **Rules and edge cases:**
  1. The list is text with question numbers, tested.
  2. Flags show too (ARE-025), tested.
  3. Digits follow the numeral setting, tested.
  4. Each item links to its question, tested.
  5. Time keeps running, tested.
- **Data:** Summary fields.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Summary content behavior (unit tests).
  - [ ] Summary content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1381 Summary and submit

- **Parent / sub-features:** Exam rules: Unanswered summary.
- **What it does:** the summary comes with the confirmation.
- **Rules and edge cases:**
  1. Submit stays a deliberate action, tested.
  2. The summary never blocks submit, tested.
  3. Wording is plain, tested.
  4. Confirmation follows the exam rules, tested.
  5. Autosave is unaffected (ARE-023), tested.
- **Data:** Flow rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Summary and submit behavior (unit tests).
  - [ ] Summary and submit display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1382 Summary accessibility

- **Parent / sub-features:** Exam rules: Unanswered summary.
- **What it does:** it works with every input method.
- **Rules and edge cases:**
  1. The list is a real list, tested.
  2. Keyboard use is complete, tested.
  3. Screen readers hear the count, tested.
  4. Large text works, tested.
  5. Direction follows the locale, tested.
- **Data:** Access rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Summary accessibility behavior (unit tests).
  - [ ] Summary accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1383 Summary offline

- **Parent / sub-features:** Exam rules: Unanswered summary.
- **What it does:** offline exams show the same summary.
- **Rules and edge cases:**
  1. Packs carry the logic, tested.
  2. No network is needed, tested.
  3. The summary shows after sync only for results, tested.
  4. Events stay on the device, tested.
  5. Wording is plain, tested.
- **Data:** Pack rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Summary offline behavior (unit tests).
  - [ ] Summary offline display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1384 Accessibility

- **Parent / sub-features:** Exam rules: Unanswered summary.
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

### ARE-1385 Export and import

- **Parent / sub-features:** Exam rules: Unanswered summary.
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
