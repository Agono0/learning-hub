# 24.222 Exam paper form versions depth (detailed entries)

Header: repo checked at commit f242682. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1440+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1440 Form model

- **Parent / sub-features:** Exam rules: Paper form versions.
- **What it does:** a paper exam can have forms A and B with the same content in a different order.
- **Rules and edge cases:**
  1. Forms come from the same question set, tested.
  2. Order differs by form, tested.
  3. Each form has its own answer sheet (ARE-523), tested.
  4. Forms version with the exam (ARE-378), tested.
  5. The editor outline (ARE-419) lists forms, tested.
- **Data:** Form rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Form model behavior (unit tests).
  - [ ] Form model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1441 Form keys

- **Parent / sub-features:** Exam rules: Paper form versions.
- **What it does:** each form has its own key.
- **Rules and edge cases:**
  1. Keys use stable ids, tested.
  2. Marking uses the form the paper carries, tested.
  3. A form code prints on the paper, tested.
  4. Mismatches are flagged, tested.
  5. Tests cover each, tested.
- **Data:** Key rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Form keys behavior (unit tests).
  - [ ] Form keys display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1442 Form print

- **Parent / sub-features:** Exam rules: Paper form versions.
- **What it does:** forms print as a package (ARE-522).
- **Rules and edge cases:**
  1. Print uses the regional layout (ARE-155), tested.
  2. Reprints keep the version (ARE-525), tested.
  3. A text form exists (ARE-527), tested.
  4. Prints are logged, tested.
  5. Prints hold no learner data, tested.
- **Data:** Print jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Form print behavior (unit tests).
  - [ ] Form print display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1443 Form statistics

- **Parent / sub-features:** Exam rules: Paper form versions.
- **What it does:** statistics merge across forms.
- **Rules and edge cases:**
  1. Per-question stats use stable ids, tested.
  2. Small groups hide aggregates, tested.
  3. No learner names appear, tested.
  4. Exports follow the same limits, tested.
  5. Notes state the forms used, tested.
- **Data:** Stats rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Form statistics behavior (unit tests).
  - [ ] Form statistics display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1444 Accessibility

- **Parent / sub-features:** Exam rules: Paper form versions.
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

### ARE-1445 Export and import

- **Parent / sub-features:** Exam rules: Paper form versions.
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
