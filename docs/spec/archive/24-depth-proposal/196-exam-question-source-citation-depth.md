# 24.196 Exam question source citation depth (detailed entries)

Header: repo checked at commit 7b9de55. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1284+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1284 Citation field

- **Parent / sub-features:** Exam rules: Source citation.
- **What it does:** authors can note where a question came from.
- **Rules and edge cases:**
  1. The field is optional, tested.
  2. Text is the author's own, tested.
  3. It is staff only by default, tested.
  4. It versions with the question (ARE-378), tested.
  5. The editor outline (ARE-419) shows it, tested.
- **Data:** Citation text.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Citation field behavior (unit tests).
  - [ ] Citation field display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1285 Citation visibility

- **Parent / sub-features:** Exam rules: Source citation.
- **What it does:** the author decides if learners see it.
- **Rules and edge cases:**
  1. Hidden from learners by default, tested.
  2. Review shows it only if allowed (ARE-744), tested.
  3. The choice shows in the editor, tested.
  4. Changes are logged, tested.
  5. Exports follow the same choice, tested.
- **Data:** Visibility flags.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Citation visibility behavior (unit tests).
  - [ ] Citation visibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1286 Citation and duplication

- **Parent / sub-features:** Exam rules: Source citation.
- **What it does:** citations travel with copies (ARE-379).
- **Rules and edge cases:**
  1. Copies keep the citation, tested.
  2. The copy report lists changes, tested.
  3. No cross-workspace copy unless allowed (ARE-585), tested.
  4. Undo is one action, tested.
  5. Archiving keeps it (ARE-474), tested.
- **Data:** Copy records.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Citation and duplication behavior (unit tests).
  - [ ] Citation and duplication display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1287 Citation honesty

- **Parent / sub-features:** Exam rules: Source citation.
- **What it does:** citations are the author's own statement.
- **Rules and edge cases:**
  1. No automatic checking, tested.
  2. No claim of licence is made by the product, tested.
  3. Wording says it is a note, tested.
  4. Staff can clear it, tested.
  5. Clearing is logged, tested.
- **Data:** Wording rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Citation honesty behavior (unit tests).
  - [ ] Citation honesty display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1288 Accessibility

- **Parent / sub-features:** Exam rules: Source citation.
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

### ARE-1289 Export and import

- **Parent / sub-features:** Exam rules: Source citation.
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
