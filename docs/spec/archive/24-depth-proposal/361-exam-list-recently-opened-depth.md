# 24.361 Exam list recently opened depth (detailed entries)

Header: repo checked at commit 3317f96. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2274+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2274 Recent model

- **Parent / sub-features:** Exam rules: Exam list recent items.
- **What it does:** staff see exams they opened lately.
- **Rules and edge cases:**
  1. The list is short, tested.
  2. It is personal, tested.
  3. Entries clear on request, tested.
  4. It never changes the exams, tested.
  5. Wording is plain, tested.
- **Data:** Recent rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Recent model behavior (unit tests).
  - [ ] Recent model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2275 Access

- **Parent / sub-features:** Exam rules: Exam list recent items.
- **What it does:** recent items respect access.
- **Rules and edge cases:**
  1. Lost access removes the entry, tested.
  2. No cross-workspace entries (ARE-585), tested.
  3. Substitutes see within scope (ARE-846), tested.
  4. Entries are not logged as events, tested.
  5. Tests cover each, tested.
- **Data:** Access rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Access behavior (unit tests).
  - [ ] Access display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2276 Archiving

- **Parent / sub-features:** Exam rules: Exam list recent items.
- **What it does:** archived exams drop out quietly (ARE-474).
- **Rules and edge cases:**
  1. The list says so once, tested.
  2. No data is lost, tested.
  3. Entries are not shared, tested.
  4. Order is newest first, tested.
  5. Tests cover each, tested.
- **Data:** Archiving rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Archiving behavior (unit tests).
  - [ ] Archiving display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2277 Accessibility

- **Parent / sub-features:** Exam rules: Exam list recent items.
- **What it does:** the list works with every input method.
- **Rules and edge cases:**
  1. Keyboard use is complete (ARE-121), tested.
  2. Screen readers hear each row, tested.
  3. Large text works, tested.
  4. Direction follows the locale, tested.
  5. Tests cover each, tested.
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

### ARE-2278 Accessibility

- **Parent / sub-features:** Exam rules: Exam list recent items.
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

### ARE-2279 Export and import

- **Parent / sub-features:** Exam rules: Exam list recent items.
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
