# 24.155 Exam question word bank authoring depth (detailed entries)

Header: repo checked at commit ab32b18. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1038+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1038 Word bank model

- **Parent / sub-features:** Exam rules: Word bank.
- **What it does:** a text with blanks filled from a shared bank of words.
- **Rules and edge cases:**
  1. One to eight blanks and a bank of up to twelve words, tested.
  2. Each blank has one correct word, tested.
  3. Extra words may be distractors, tested.
  4. The model versions with the question (ARE-378), tested.
  5. The editor outline (ARE-419) shows the blank count, tested.
- **Data:** Blank and bank configs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Word bank model behavior (unit tests).
  - [ ] Word bank model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1039 Word bank editing

- **Parent / sub-features:** Exam rules: Word bank.
- **What it does:** the author edits the bank quickly.
- **Rules and edge cases:**
  1. One word per line paste, tested.
  2. Duplicate words are flagged, tested.
  3. A word can serve more than one blank only if set, tested.
  4. Empty words block saving, tested.
  5. The editor previews the learner view, tested.
- **Data:** Draft bank.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Word bank editing behavior (unit tests).
  - [ ] Word bank editing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1040 Word bank scoring

- **Parent / sub-features:** Exam rules: Word bank.
- **What it does:** credit is per blank.
- **Rules and edge cases:**
  1. Equal credit per blank by default, tested.
  2. All-or-nothing is optional, tested.
  3. The score line shows blanks right out of total, tested.
  4. The rule shows before the attempt, tested.
  5. Review (ARE-744) shows each blank, tested.
- **Data:** Scoring config.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Word bank scoring behavior (unit tests).
  - [ ] Word bank scoring display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1041 Word bank without drag

- **Parent / sub-features:** Exam rules: Word bank.
- **What it does:** learners can fill blanks without drag.
- **Rules and edge cases:**
  1. Select a word, then select a blank, tested.
  2. Keyboard use is complete, tested.
  3. Screen readers hear bank and blanks, tested.
  4. Time extensions apply as in other types, tested.
  5. Results are the same as the drag path, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Word bank without drag behavior (unit tests).
  - [ ] Word bank without drag display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1042 Word bank in right-to-left layout

- **Parent / sub-features:** Exam rules: Word bank.
- **What it does:** the text and bank follow the reading direction.
- **Rules and edge cases:**
  1. Blanks order in reading order, tested.
  2. The bank sits on the reading-end side, tested.
  3. Words keep their own direction, tested.
  4. Tests cover both locales, tested.
  5. Long words wrap, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Word bank in right-to-left layout behavior (unit tests).
  - [ ] Word bank in right-to-left layout display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1043 Word bank import and export

- **Parent / sub-features:** Exam rules: Word bank.
- **What it does:** word bank questions travel through import and export.
- **Rules and edge cases:**
  1. Banks export with blanks and key, tested.
  2. Import checks bank and blank counts, tested.
  3. Bad rows are listed, not dropped, tested.
  4. Round trip keeps order, tested.
  5. Exports hold no learner data, tested.
- **Data:** Format entries.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Word bank import and export behavior (unit tests).
  - [ ] Word bank import and export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
