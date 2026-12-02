# 24.344 Exam marker anchor papers depth (detailed entries)

Header: repo checked at commit 9c036d3. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2172+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2172 Anchor model

- **Parent / sub-features:** Exam rules: Marker anchor papers.
- **What it does:** a lead can pick marked papers as examples for other markers.
- **Rules and edge cases:**
  1. Anchors are chosen by the lead, tested.
  2. Markers see anchors with their marks, tested.
  3. Anchors are anonymous (ARE-361), tested.
  4. Anchors are per question, tested.
  5. It versions with the exam (ARE-378), tested.
- **Data:** Anchor rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Anchor model behavior (unit tests).
  - [ ] Anchor model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2173 Use

- **Parent / sub-features:** Exam rules: Marker anchor papers.
- **What it does:** anchors guide marking, not replace it.
- **Rules and edge cases:**
  1. No automatic comparison, tested.
  2. Marks change only by a deliberate action, tested.
  3. Second marking follows ARE-363, tested.
  4. Keyboard workflow follows ARE-364, tested.
  5. Tests cover each, tested.
- **Data:** Use rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Use behavior (unit tests).
  - [ ] Use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2174 Privacy

- **Parent / sub-features:** Exam rules: Marker anchor papers.
- **What it does:** anchors hide learner identity.
- **Rules and edge cases:**
  1. Names and numbers are removed, tested.
  2. Access is logged, tested.
  3. No cross-workspace use (ARE-585), tested.
  4. Substitutes see them within scope (ARE-846), tested.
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

### ARE-2175 Retention

- **Parent / sub-features:** Exam rules: Marker anchor papers.
- **What it does:** anchors follow retention rules.
- **Rules and edge cases:**
  1. Archiving follows ARE-474, tested.
  2. Deletion is one logged action, tested.
  3. Exports exclude anchors by default, tested.
  4. Duplicates drop anchors (ARE-379), tested.
  5. Tests cover each, tested.
- **Data:** Retention rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Retention behavior (unit tests).
  - [ ] Retention display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2176 Accessibility

- **Parent / sub-features:** Exam rules: Marker anchor papers.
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

### ARE-2177 Export and import

- **Parent / sub-features:** Exam rules: Marker anchor papers.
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
