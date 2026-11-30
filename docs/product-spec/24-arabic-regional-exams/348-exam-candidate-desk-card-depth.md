# 24.348 Exam candidate desk card depth (detailed entries)

Header: repo checked at commit 9c036d3. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2196+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2196 Card model

- **Parent / sub-features:** Exam rules: Candidate desk card.
- **What it does:** a small card marks each desk in a room.
- **Rules and edge cases:**
  1. It shows candidate number and seat, tested.
  2. It can show the learner name if chosen, tested.
  3. It prints in bulk, tested.
  4. It versions with the exam (ARE-378), tested.
  5. Wording is plain, tested.
- **Data:** Card rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Card model behavior (unit tests).
  - [ ] Card model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2197 Print

- **Parent / sub-features:** Exam rules: Candidate desk card.
- **What it does:** cards follow the print rules (ARE-246).
- **Rules and edge cases:**
  1. Regional layout applies (ARE-155), tested.
  2. Digits follow the numeral setting, tested.
  3. A text form exists (ARE-527), tested.
  4. Prints are logged, tested.
  5. Reprints keep the version (ARE-525), tested.
- **Data:** Print rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Print behavior (unit tests).
  - [ ] Print display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2198 Privacy

- **Parent / sub-features:** Exam rules: Candidate desk card.
- **What it does:** names on cards are optional.
- **Rules and edge cases:**
  1. Default is number only, tested.
  2. Access is logged, tested.
  3. No cross-workspace use (ARE-585), tested.
  4. Anonymous marking is unaffected (ARE-361), tested.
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

### ARE-2199 Accommodations

- **Parent / sub-features:** Exam rules: Candidate desk card.
- **What it does:** cards never show accommodations.
- **Rules and edge cases:**
  1. Accommodation rows stay separate (ARE-452), tested.
  2. The staff card shows them instead (ARE-1081), tested.
  3. Extra time stays off the desk card, tested.
  4. Changes are logged, tested.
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

### ARE-2200 Accessibility

- **Parent / sub-features:** Exam rules: Candidate desk card.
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

### ARE-2201 Export and import

- **Parent / sub-features:** Exam rules: Candidate desk card.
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
