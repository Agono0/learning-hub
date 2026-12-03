# 24.327 Exam marker workload display depth (detailed entries)

Header: repo checked at commit c49e4ec. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2070+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2070 Display model

- **Parent / sub-features:** Exam rules: Marker workload display.
- **What it does:** a lead sees how many papers each marker has left.
- **Rules and edge cases:**
  1. Counts are numbers only, tested.
  2. The view is staff only, tested.
  3. It never ranks markers, tested.
  4. Counts update on save, tested.
  5. It versions with the exam (ARE-378), tested.
- **Data:** Display rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Display model behavior (unit tests).
  - [ ] Display model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2071 Privacy

- **Parent / sub-features:** Exam rules: Marker workload display.
- **What it does:** markers see only their own count.
- **Rules and edge cases:**
  1. No comparison between markers, tested.
  2. No timing data per paper, tested.
  3. Access is logged, tested.
  4. No cross-workspace use (ARE-585), tested.
  5. Tests cover each, tested.
- **Data:** Privacy rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Privacy behavior (unit tests).
  - [ ] Privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2072 Balancing

- **Parent / sub-features:** Exam rules: Marker workload display.
- **What it does:** leads can move papers between markers.
- **Rules and edge cases:**
  1. Moves are one logged action, tested.
  2. Marked papers stay with their marker, tested.
  3. Anonymity applies (ARE-361), tested.
  4. Substitutes act within scope (ARE-846), tested.
  5. Tests cover each, tested.
- **Data:** Balancing rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Balancing behavior (unit tests).
  - [ ] Balancing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2073 Accessibility

- **Parent / sub-features:** Exam rules: Marker workload display.
- **What it does:** the view has a table form.
- **Rules and edge cases:**
  1. Digits follow the numeral setting, tested.
  2. Keyboard use is complete (ARE-121), tested.
  3. Screen readers hear each row, tested.
  4. Large text works, tested.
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

### ARE-2074 Accessibility

- **Parent / sub-features:** Exam rules: Marker workload display.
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

### ARE-2075 Export and import

- **Parent / sub-features:** Exam rules: Marker workload display.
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
