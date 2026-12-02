# 24.238 Exam learner review filters depth (detailed entries)

Header: repo checked at commit e70a565. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1536+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1536 Filter model

- **Parent / sub-features:** Exam rules: Review filters.
- **What it does:** in review a learner can show only some questions (ARE-744).
- **Rules and edge cases:**
  1. Filters are wrong, flagged, skipped and all, tested.
  2. Flags come from the exam (ARE-025), tested.
  3. Counts are text, tested.
  4. Digits follow the numeral setting, tested.
  5. Filters persist for the session only, tested.
- **Data:** Filter state.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Filter model behavior (unit tests).
  - [ ] Filter model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1537 Filter release

- **Parent / sub-features:** Exam rules: Review filters.
- **What it does:** filters follow what was released.
- **Rules and edge cases:**
  1. Only released items appear, tested.
  2. Hidden items are not hinted at, tested.
  3. Release follows ARE-909, tested.
  4. Wording is plain, tested.
  5. Teachers can turn filters off, tested.
- **Data:** Release flags.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Filter release behavior (unit tests).
  - [ ] Filter release display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1538 Filter and practice

- **Parent / sub-features:** Exam rules: Review filters.
- **What it does:** a filtered set can start practice (ARE-316).
- **Rules and edge cases:**
  1. Starting is optional, tested.
  2. Practice labeling stays distinct (ARE-765), tested.
  3. Practice never changes official marks, tested.
  4. The learner can hide the offer, tested.
  5. No cross-workspace data (ARE-585), tested.
- **Data:** Link rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Filter and practice behavior (unit tests).
  - [ ] Filter and practice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1539 Filter accessibility

- **Parent / sub-features:** Exam rules: Review filters.
- **What it does:** filters work with every input method.
- **Rules and edge cases:**
  1. Buttons have text names, tested.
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
  - [ ] Filter accessibility behavior (unit tests).
  - [ ] Filter accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1540 Accessibility

- **Parent / sub-features:** Exam rules: Review filters.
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

### ARE-1541 Export and import

- **Parent / sub-features:** Exam rules: Review filters.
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
