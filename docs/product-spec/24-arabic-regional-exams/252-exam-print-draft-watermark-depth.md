# 24.252 Exam print draft watermark depth (detailed entries)

Header: repo checked at commit 3dd521d. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1620+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1620 Watermark model

- **Parent / sub-features:** Exam rules: Draft watermark.
- **What it does:** printed previews of unpublished exams carry a draft mark.
- **Rules and edge cases:**
  1. The mark is on by default for drafts, tested.
  2. It is text, tested.
  3. It never covers question text, tested.
  4. It versions with the exam (ARE-378), tested.
  5. It clears on publishing, tested.
- **Data:** Mark rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Watermark model behavior (unit tests).
  - [ ] Watermark model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1621 Watermark in packages

- **Parent / sub-features:** Exam rules: Draft watermark.
- **What it does:** print packages show the state (ARE-522).
- **Rules and edge cases:**
  1. Package checks flag draft prints, tested.
  2. Reprints keep the version (ARE-525), tested.
  3. Regional layout applies (ARE-155), tested.
  4. A text form exists (ARE-527), tested.
  5. Prints are logged, tested.
- **Data:** Package rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Watermark in packages behavior (unit tests).
  - [ ] Watermark in packages display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1622 Watermark honesty

- **Parent / sub-features:** Exam rules: Draft watermark.
- **What it does:** the mark is a label, not protection.
- **Rules and edge cases:**
  1. Wording says draft, tested.
  2. No claim of leak protection, tested.
  3. Staff are reminded to collect copies, tested.
  4. Text is plain, tested.
  5. Learners never receive draft prints from the product, tested.
- **Data:** Wording rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Watermark honesty behavior (unit tests).
  - [ ] Watermark honesty display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1623 Watermark accessibility

- **Parent / sub-features:** Exam rules: Draft watermark.
- **What it does:** the mark does not harm reading.
- **Rules and edge cases:**
  1. Contrast stays high for text, tested.
  2. Large print keeps it small, tested.
  3. Screen readers skip it, tested.
  4. Direction follows the locale, tested.
  5. Tests cover each, tested.
- **Data:** Access rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Watermark accessibility behavior (unit tests).
  - [ ] Watermark accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1624 Accessibility

- **Parent / sub-features:** Exam rules: Draft watermark.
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

### ARE-1625 Export and import

- **Parent / sub-features:** Exam rules: Draft watermark.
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
