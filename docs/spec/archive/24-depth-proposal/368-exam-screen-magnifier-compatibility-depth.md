# 24.368 Exam screen magnifier compatibility depth (detailed entries)

Header: repo checked at commit 92bfbf1. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2316+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2316 Support model

- **Parent / sub-features:** Exam rules: Magnifier compatibility.
- **What it does:** the exam works with common screen magnifiers.
- **Rules and edge cases:**
  1. Layout reflows without hiding controls, tested.
  2. The timer stays reachable, tested.
  3. Fixed bars never cover answers, tested.
  4. Support claims are marked [unverified] until tested, tested.
  5. It versions with the exam (ARE-378), tested.
- **Data:** Support rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Support model behavior (unit tests).
  - [ ] Support model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2317 Navigation

- **Parent / sub-features:** Exam rules: Magnifier compatibility.
- **What it does:** navigation stays usable when zoomed.
- **Rules and edge cases:**
  1. Navigation follows ARE-025, tested.
  2. Focus stays visible, tested.
  3. Flags and saves remain visible (ARE-023), tested.
  4. Direction follows the locale, tested.
  5. Tests cover each, tested.
- **Data:** Navigation rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Navigation behavior (unit tests).
  - [ ] Navigation display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2318 Testing

- **Parent / sub-features:** Exam rules: Magnifier compatibility.
- **What it does:** compatibility is tested.
- **Rules and edge cases:**
  1. Tests cover each question type, tested.
  2. Large text and zoom are both covered, tested.
  3. Reports list known gaps, tested.
  4. Keyboard use is complete (ARE-121), tested.
  5. Screen readers are tested too, tested.
- **Data:** Testing rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Testing behavior (unit tests).
  - [ ] Testing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2319 Accommodations

- **Parent / sub-features:** Exam rules: Magnifier compatibility.
- **What it does:** teachers can note a magnifier need.
- **Rules and edge cases:**
  1. The note is staff only (ARE-452), tested.
  2. No health reasons are stored, tested.
  3. Preview with accommodations is available (ARE-1081), tested.
  4. Extra time follows ARE-320, tested.
  5. Tests cover each, tested.
- **Data:** Accommodations rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Accommodations behavior (unit tests).
  - [ ] Accommodations display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2320 Accessibility

- **Parent / sub-features:** Exam rules: Magnifier compatibility.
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

### ARE-2321 Export and import

- **Parent / sub-features:** Exam rules: Magnifier compatibility.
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
