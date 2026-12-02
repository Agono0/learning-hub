# 24.239 Exam overall attempt comment depth (detailed entries)

Header: repo checked at commit e70a565. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1542+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1542 Comment model

- **Parent / sub-features:** Exam rules: Overall comment.
- **What it does:** a teacher can leave one comment on a whole attempt.
- **Rules and edge cases:**
  1. The comment is text, tested.
  2. It belongs to the attempt, tested.
  3. Edits keep a history, tested.
  4. Length is limited and shown, tested.
  5. Versions are noted (ARE-378), tested.
- **Data:** Comment rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Comment model behavior (unit tests).
  - [ ] Comment model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1543 Comment release

- **Parent / sub-features:** Exam rules: Overall comment.
- **What it does:** it shows with the release rules (ARE-909).
- **Rules and edge cases:**
  1. Learners see their own comment only, tested.
  2. Drafts never show, tested.
  3. Review shows it first (ARE-744), tested.
  4. Release is logged, tested.
  5. Undo is one action until release, tested.
- **Data:** Release flags.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Comment release behavior (unit tests).
  - [ ] Comment release display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1544 Comment bank

- **Parent / sub-features:** Exam rules: Overall comment.
- **What it does:** teachers reuse their own short comments.
- **Rules and edge cases:**
  1. The bank is per teacher, tested.
  2. Items insert then edit, tested.
  3. No learner data in the bank, tested.
  4. Delete is one action, tested.
  5. Items are plain text, tested.
- **Data:** Bank rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Comment bank behavior (unit tests).
  - [ ] Comment bank display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1545 Comment accessibility

- **Parent / sub-features:** Exam rules: Overall comment.
- **What it does:** comments work with every input method.
- **Rules and edge cases:**
  1. Labelled field, tested.
  2. Keyboard use is complete, tested.
  3. Screen readers hear the author and date, tested.
  4. Direction follows each comment's language, tested.
  5. Large text works, tested.
- **Data:** Access rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Comment accessibility behavior (unit tests).
  - [ ] Comment accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1546 Accessibility

- **Parent / sub-features:** Exam rules: Overall comment.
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

### ARE-1547 Export and import

- **Parent / sub-features:** Exam rules: Overall comment.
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
