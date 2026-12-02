# 24.136 Exam results learner reflection depth (detailed entries)

Header: repo checked at commit 2c2b9bc. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-924+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-924 Reflection prompt

- **Parent / sub-features:** Exam rules: Learner reflection.
- **What it does:** after results, the learner may write a short reflection.
- **Rules and edge cases:**
  1. Reflection is optional, tested.
  2. Prompts come from the teacher or a default list, tested.
  3. Reflections are private to the learner by default, tested.
  4. The learner can share with the teacher, tested.
  5. Text length has a cap, tested.
- **Data:** Reflection rows.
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

### ARE-925 Reflection sharing

- **Parent / sub-features:** Exam rules: Learner reflection.
- **What it does:** sharing with the teacher is a learner choice.
- **Rules and edge cases:**
  1. Off by default, tested.
  2. Sharing names the teacher, tested.
  3. The learner can stop sharing, tested.
  4. Shared text shows as the learner wrote it, tested.
  5. Parents see it only if the learner allows, tested.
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

### ARE-926 Reflection and weak topics

- **Parent / sub-features:** Exam rules: Learner reflection.
- **What it does:** reflections can link to a weak topic (ARE-316).
- **Rules and edge cases:**
  1. Links are a learner choice, tested.
  2. Links never change scores, tested.
  3. Links never feed grading, tested.
  4. The teacher sees links only if shared, tested.
  5. Links vanish with the reflection, tested.
- **Data:** Link rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Reflection and weak topics behavior (unit tests).
  - [ ] Reflection and weak topics display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-927 Reflection history

- **Parent / sub-features:** Exam rules: Learner reflection.
- **What it does:** the learner sees past reflections per exam.
- **Rules and edge cases:**
  1. History lists by date, tested.
  2. Delete is one action with a confirm, tested.
  3. Deleted text is removed everywhere, tested.
  4. Exports hold only the learner's own text, tested.
  5. History respects retention rules, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Reflection history behavior (unit tests).
  - [ ] Reflection history display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-928 Reflection accessibility

- **Parent / sub-features:** Exam rules: Learner reflection.
- **What it does:** the reflection box works with every input method.
- **Rules and edge cases:**
  1. Labelled field, tested.
  2. Voice dictation is not blocked, tested.
  3. Draft text survives a refresh, tested.
  4. Saving shows a clear state, tested.
  5. Direction follows the typed language, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Reflection accessibility behavior (unit tests).
  - [ ] Reflection accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-929 Reflection export

- **Parent / sub-features:** Exam rules: Learner reflection.
- **What it does:** learners export their own reflections.
- **Rules and edge cases:**
  1. Export holds only the learner's text, tested.
  2. No teacher data is included, tested.
  3. The file names the exam and date, tested.
  4. Export is logged, tested.
  5. The text form is the default, tested.
- **Data:** Export jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Reflection export behavior (unit tests).
  - [ ] Reflection export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
