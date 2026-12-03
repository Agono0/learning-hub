# 24.230 Exam author read-through view depth (detailed entries)

Header: repo checked at commit 6875932. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1488+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1488 View content

- **Parent / sub-features:** Exam rules: Read-through view.
- **What it does:** authors read the exam as one flow before publishing.
- **Rules and edge cases:**
  1. The view shows questions in learner order, tested.
  2. Mark values show, tested.
  3. Instructions show in place, tested.
  4. It is read only, tested.
  5. Versions are noted (ARE-378), tested.
- **Data:** View fields.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] View content behavior (unit tests).
  - [ ] View content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1489 View checks

- **Parent / sub-features:** Exam rules: Read-through view.
- **What it does:** simple checks show as text.
- **Rules and edge cases:**
  1. Missing alt text is listed, tested.
  2. Missing keys are listed, tested.
  3. Checks never block publishing, tested.
  4. Checks can be hidden, tested.
  5. Items link to the editor (ARE-419), tested.
- **Data:** Check rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] View checks behavior (unit tests).
  - [ ] View checks display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1490 View accessibility

- **Parent / sub-features:** Exam rules: Read-through view.
- **What it does:** the view works with every input method.
- **Rules and edge cases:**
  1. Keyboard use is complete, tested.
  2. Screen readers hear the order, tested.
  3. Large text works, tested.
  4. Direction follows the locale, tested.
  5. Print is available (ARE-246), tested.
- **Data:** Access rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] View accessibility behavior (unit tests).
  - [ ] View accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1491 View and previews

- **Parent / sub-features:** Exam rules: Read-through view.
- **What it does:** learner preview is separate.
- **Rules and edge cases:**
  1. Preview with accommodations is available (ARE-1081), tested.
  2. The read-through shows no timer, tested.
  3. No data is stored, tested.
  4. Wording is plain, tested.
  5. Switching is one action, tested.
- **Data:** Preview rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] View and previews behavior (unit tests).
  - [ ] View and previews display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1492 Accessibility

- **Parent / sub-features:** Exam rules: Read-through view.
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

### ARE-1493 Export and import

- **Parent / sub-features:** Exam rules: Read-through view.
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
