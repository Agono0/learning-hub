# 24.228 Exam term glossary hints depth (detailed entries)

Header: repo checked at commit 6875932. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1476+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1476 Glossary model

- **Parent / sub-features:** Exam rules: Glossary hints.
- **What it does:** authors can attach short term explanations to a question.
- **Rules and edge cases:**
  1. Terms are the author's own, tested.
  2. Each has a short plain text, tested.
  3. Terms version with the question (ARE-378), tested.
  4. The editor outline (ARE-419) lists them, tested.
  5. Length is limited and shown, tested.
- **Data:** Term rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Glossary model behavior (unit tests).
  - [ ] Glossary model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1477 Glossary display

- **Parent / sub-features:** Exam rules: Glossary hints.
- **What it does:** learners open a term on request.
- **Rules and edge cases:**
  1. Terms are marked by shape, not color alone, tested.
  2. Opening never pauses the timer, tested.
  3. Text localizes, tested.
  4. Keyboard use is complete, tested.
  5. Screen readers hear the term and text, tested.
- **Data:** Display rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Glossary display behavior (unit tests).
  - [ ] Glossary display display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1478 Glossary fairness

- **Parent / sub-features:** Exam rules: Glossary hints.
- **What it does:** terms never give away answers.
- **Rules and edge cases:**
  1. Authors are reminded in plain text, tested.
  2. Terms are visible to all learners equally, tested.
  3. Review shows them (ARE-744), tested.
  4. Changes are logged, tested.
  5. Practice labeling stays distinct (ARE-765), tested.
- **Data:** Fairness rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Glossary fairness behavior (unit tests).
  - [ ] Glossary fairness display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1479 Glossary print

- **Parent / sub-features:** Exam rules: Glossary hints.
- **What it does:** printed papers list terms (ARE-246).
- **Rules and edge cases:**
  1. Terms print beside the question or at the end, tested.
  2. Regional layout applies (ARE-155), tested.
  3. A text form exists (ARE-527), tested.
  4. Reprints keep the version (ARE-525), tested.
  5. Prints are logged, tested.
- **Data:** Print rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Glossary print behavior (unit tests).
  - [ ] Glossary print display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1480 Accessibility

- **Parent / sub-features:** Exam rules: Glossary hints.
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

### ARE-1481 Export and import

- **Parent / sub-features:** Exam rules: Glossary hints.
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
