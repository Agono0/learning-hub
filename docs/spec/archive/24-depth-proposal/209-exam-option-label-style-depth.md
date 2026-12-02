# 24.209 Exam option label style depth (detailed entries)

Header: repo checked at commit 65d4bb8. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1362+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1362 Label choices

- **Parent / sub-features:** Exam rules: Option label style.
- **What it does:** options are labelled with Arabic letters, Latin letters or numbers.
- **Rules and edge cases:**
  1. The teacher chooses per exam, tested.
  2. Arabic letters follow the usual order [unverified], tested.
  3. Labels are text, tested.
  4. Labels version with the exam (ARE-378), tested.
  5. The editor outline (ARE-419) shows the choice, tested.
- **Data:** Label configs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Label choices behavior (unit tests).
  - [ ] Label choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1363 Label and answer keys

- **Parent / sub-features:** Exam rules: Option label style.
- **What it does:** keys use stable ids, not labels.
- **Rules and edge cases:**
  1. Relabelling never changes the key, tested.
  2. Shuffled options keep their ids, tested.
  3. Review shows the labels the learner saw (ARE-744), tested.
  4. Exports carry both, tested.
  5. Tests cover each, tested.
- **Data:** Key rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Label and answer keys behavior (unit tests).
  - [ ] Label and answer keys display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1364 Label speech

- **Parent / sub-features:** Exam rules: Option label style.
- **What it does:** labels are spoken in the right language.
- **Rules and edge cases:**
  1. Language tags are set, tested.
  2. Screen readers say the label then the text, tested.
  3. Digits follow the numeral setting, tested.
  4. No letter-by-letter reading, tested.
  5. Direction follows the locale, tested.
- **Data:** Speech rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Label speech behavior (unit tests).
  - [ ] Label speech display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1365 Label print

- **Parent / sub-features:** Exam rules: Option label style.
- **What it does:** printed papers match the screen (ARE-246).
- **Rules and edge cases:**
  1. Labels print the same, tested.
  2. Answer sheets match (ARE-523), tested.
  3. Regional layout applies (ARE-155), tested.
  4. Reprints keep the version (ARE-525), tested.
  5. A text form exists (ARE-527), tested.
- **Data:** Print rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Label print behavior (unit tests).
  - [ ] Label print display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1366 Accessibility

- **Parent / sub-features:** Exam rules: Option label style.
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

### ARE-1367 Export and import

- **Parent / sub-features:** Exam rules: Option label style.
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
