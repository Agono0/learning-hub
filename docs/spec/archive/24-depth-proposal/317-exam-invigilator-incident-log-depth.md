# 24.317 Exam invigilator incident log depth (detailed entries)

Header: repo checked at commit 6a024e7. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2010+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2010 Log model

- **Parent / sub-features:** Exam rules: Invigilator incident log.
- **What it does:** invigilators note incidents during a sitting.
- **Rules and edge cases:**
  1. An entry has time, type and a short plain note, tested.
  2. Types are a short fixed list, tested.
  3. Entries are staff only, tested.
  4. Entries are not verdicts, tested.
  5. Entries are logged with the author, tested.
- **Data:** Log rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Log model behavior (unit tests).
  - [ ] Log model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2011 Learners

- **Parent / sub-features:** Exam rules: Invigilator incident log.
- **What it does:** learners are not named by default.
- **Rules and edge cases:**
  1. Entries can name a candidate number, tested.
  2. Names show only to staff with the exam, tested.
  3. Anonymous marking is unaffected (ARE-361), tested.
  4. No cross-workspace use (ARE-585), tested.
  5. Tests cover each, tested.
- **Data:** Learners rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Learners behavior (unit tests).
  - [ ] Learners display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2012 Hybrid sittings

- **Parent / sub-features:** Exam rules: Invigilator incident log.
- **What it does:** paper and device sittings share the log.
- **Rules and edge cases:**
  1. Print is available (ARE-246), tested.
  2. A text form exists (ARE-527), tested.
  3. Regional layout applies (ARE-155), tested.
  4. Times follow ARE-453, tested.
  5. Tests cover each, tested.
- **Data:** Hybrid rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Hybrid sittings behavior (unit tests).
  - [ ] Hybrid sittings display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2013 Follow up

- **Parent / sub-features:** Exam rules: Invigilator incident log.
- **What it does:** staff decide what follows.
- **Rules and edge cases:**
  1. Integrity rules stay separate (ARE-034), tested.
  2. No automatic penalty, tested.
  3. Entries can be exported by staff, tested.
  4. Retention follows the rules, tested.
  5. Tests cover each, tested.
- **Data:** Follow rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Follow up behavior (unit tests).
  - [ ] Follow up display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2014 Accessibility

- **Parent / sub-features:** Exam rules: Invigilator incident log.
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

### ARE-2015 Export and import

- **Parent / sub-features:** Exam rules: Invigilator incident log.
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
