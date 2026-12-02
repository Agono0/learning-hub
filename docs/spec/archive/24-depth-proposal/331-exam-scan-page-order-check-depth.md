# 24.331 Exam scan page order check depth (detailed entries)

Header: repo checked at commit c49e4ec. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2094+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2094 Check model

- **Parent / sub-features:** Exam rules: Scan page order check.
- **What it does:** the tool shows pages in order before marking starts.
- **Rules and edge cases:**
  1. Pages show as thumbnails, tested.
  2. Missing numbers are flagged, tested.
  3. Staff can reorder pages, tested.
  4. Reordering is logged, tested.
  5. Wording is plain, tested.
- **Data:** Check rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Check model behavior (unit tests).
  - [ ] Check model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2095 Numbers

- **Parent / sub-features:** Exam rules: Scan page order check.
- **What it does:** page numbers come from the paper (ARE-246).
- **Rules and edge cases:**
  1. Numbers follow the page numbering rule, tested.
  2. Digits follow the numeral setting, tested.
  3. Regional layout applies (ARE-155), tested.
  4. A text form exists (ARE-527), tested.
  5. Tests cover each, tested.
- **Data:** Numbers rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Numbers behavior (unit tests).
  - [ ] Numbers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2096 Marking

- **Parent / sub-features:** Exam rules: Scan page order check.
- **What it does:** marking starts only when staff confirm.
- **Rules and edge cases:**
  1. Confirmation is one action, tested.
  2. Marked sheets are not reordered silently, tested.
  3. Anonymous marking applies (ARE-361), tested.
  4. Second marking follows ARE-363, tested.
  5. Tests cover each, tested.
- **Data:** Marking rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Marking behavior (unit tests).
  - [ ] Marking display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2097 Accessibility

- **Parent / sub-features:** Exam rules: Scan page order check.
- **What it does:** the check works with every input method.
- **Rules and edge cases:**
  1. Keyboard use is complete (ARE-121), tested.
  2. Screen readers hear page order, tested.
  3. Large text works, tested.
  4. Contrast is kept, tested.
  5. Direction follows the locale, tested.
- **Data:** Accessibility rows.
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

### ARE-2098 Accessibility

- **Parent / sub-features:** Exam rules: Scan page order check.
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

### ARE-2099 Export and import

- **Parent / sub-features:** Exam rules: Scan page order check.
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
