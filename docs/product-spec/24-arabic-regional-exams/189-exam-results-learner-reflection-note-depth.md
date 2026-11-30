# 24.189 Exam results learner reflection note depth (detailed entries)

Header: repo checked at commit eee9603. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1242+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1242 Reflection prompt

- **Parent / sub-features:** Exam rules: Reflection note.
- **What it does:** after release a learner can write a short note on their result.
- **Rules and edge cases:**
  1. The note is optional, tested.
  2. The prompt is the teacher's own, tested.
  3. The note is private to the learner by default, tested.
  4. Notes version with the attempt, tested.
  5. Length is limited and shown, tested.
- **Data:** Note rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Reflection prompt behavior (unit tests).
  - [ ] Reflection prompt display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1243 Reflection sharing

- **Parent / sub-features:** Exam rules: Reflection note.
- **What it does:** a learner may share a note with the teacher.
- **Rules and edge cases:**
  1. Sharing is a deliberate action, tested.
  2. It can be taken back, tested.
  3. The teacher sees only shared notes, tested.
  4. Sharing is logged, tested.
  5. No other learner sees it, tested.
- **Data:** Share flags.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Reflection sharing behavior (unit tests).
  - [ ] Reflection sharing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1244 Reflection and practice

- **Parent / sub-features:** Exam rules: Reflection note.
- **What it does:** a note can lead to practice (ARE-316).
- **Rules and edge cases:**
  1. Suggestions are optional, tested.
  2. The learner can hide them, tested.
  3. They never grade, tested.
  4. No cross-workspace data (ARE-585), tested.
  5. Suggestions follow the teacher's tags, tested.
- **Data:** Link rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Reflection and practice behavior (unit tests).
  - [ ] Reflection and practice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1245 Reflection retention

- **Parent / sub-features:** Exam rules: Reflection note.
- **What it does:** notes follow the learner's own deletion choice.
- **Rules and edge cases:**
  1. Delete is one action, tested.
  2. Archived exams keep the learner's notes until deleted (ARE-474), tested.
  3. Deletion is logged without the text, tested.
  4. Exports of a learner's own data include the notes, tested.
  5. The table form is available, tested.
- **Data:** Retention rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Reflection retention behavior (unit tests).
  - [ ] Reflection retention display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1246 Accessibility

- **Parent / sub-features:** Exam rules: Reflection note.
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

### ARE-1247 Export and import

- **Parent / sub-features:** Exam rules: Reflection note.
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
