# 24.251 Exam question stem snippets depth (detailed entries)

Header: repo checked at commit 3dd521d. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1614+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1614 Snippet model

- **Parent / sub-features:** Exam rules: Stem snippets.
- **What it does:** authors save short stem phrases to reuse.
- **Rules and edge cases:**
  1. Snippets are per teacher, tested.
  2. They are plain text, tested.
  3. Inserting copies the text, tested.
  4. Edits do not change past questions, tested.
  5. Length is limited and shown, tested.
- **Data:** Snippet rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Snippet model behavior (unit tests).
  - [ ] Snippet model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1615 Snippet language

- **Parent / sub-features:** Exam rules: Stem snippets.
- **What it does:** snippets carry a language tag (ARE-480).
- **Rules and edge cases:**
  1. Mixed text keeps its direction, tested.
  2. Tags are set on insert, tested.
  3. Search finds snippets by words, tested.
  4. Digits follow the numeral setting, tested.
  5. Names are plain, tested.
- **Data:** Language rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Snippet language behavior (unit tests).
  - [ ] Snippet language display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1616 Snippet sharing

- **Parent / sub-features:** Exam rules: Stem snippets.
- **What it does:** sharing is a deliberate action.
- **Rules and edge cases:**
  1. Private by default, tested.
  2. Sharing is within the workspace only (ARE-585), tested.
  3. Sharing is logged, tested.
  4. Unsharing is one action, tested.
  5. Copies keep their text, tested.
- **Data:** Share flags.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Snippet sharing behavior (unit tests).
  - [ ] Snippet sharing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1617 Snippet accessibility

- **Parent / sub-features:** Exam rules: Stem snippets.
- **What it does:** the library works with every input method.
- **Rules and edge cases:**
  1. Labelled controls, tested.
  2. Keyboard use is complete, tested.
  3. Screen readers hear the count, tested.
  4. Large text works, tested.
  5. Direction follows the locale, tested.
- **Data:** Access rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Snippet accessibility behavior (unit tests).
  - [ ] Snippet accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1618 Accessibility

- **Parent / sub-features:** Exam rules: Stem snippets.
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

### ARE-1619 Export and import

- **Parent / sub-features:** Exam rules: Stem snippets.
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
