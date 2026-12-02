# 24.177 Exam workspace exam series depth (detailed entries)

Header: repo checked at commit 9708152. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1170+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1170 Series definition

- **Parent / sub-features:** Exam rules: Exam series.
- **What it does:** teachers group exams into a series such as a term set.
- **Rules and edge cases:**
  1. Series are per workspace, tested.
  2. An exam can belong to one series, tested.
  3. Names are unique per teacher, tested.
  4. Series show in the exam list, tested.
  5. Deleting a series keeps its exams, tested.
- **Data:** Series rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Series definition behavior (unit tests).
  - [ ] Series definition display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1171 Series ordering

- **Parent / sub-features:** Exam rules: Exam series.
- **What it does:** exams in a series have an order.
- **Rules and edge cases:**
  1. Order is by date by default, tested.
  2. Manual order is allowed, tested.
  3. Order shows in teacher and learner lists where released, tested.
  4. Changes are logged, tested.
  5. Archived exams (ARE-474) keep their place, tested.
- **Data:** Order values.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Series ordering behavior (unit tests).
  - [ ] Series ordering display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1172 Series results

- **Parent / sub-features:** Exam rules: Exam series.
- **What it does:** results can roll up across a series.
- **Rules and edge cases:**
  1. Roll-up is a teacher choice, tested.
  2. Rules for combining marks are the teacher's own and shown, tested.
  3. Missing exams are shown as missing, not zero, tested.
  4. Versions are noted (ARE-378), tested.
  5. Small groups hide aggregates, tested.
- **Data:** Roll-up rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Series results behavior (unit tests).
  - [ ] Series results display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1173 Series duplication

- **Parent / sub-features:** Exam rules: Exam series.
- **What it does:** a series duplicates with its structure (ARE-379).
- **Rules and edge cases:**
  1. Duplication copies structure, not results, tested.
  2. Dates are cleared, tested.
  3. The copy report lists exams, tested.
  4. No cross-workspace copy unless allowed (ARE-585), tested.
  5. Undo is one action, tested.
- **Data:** Copy records.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Series duplication behavior (unit tests).
  - [ ] Series duplication display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1174 Series accessibility

- **Parent / sub-features:** Exam rules: Exam series.
- **What it does:** series views work with every input method.
- **Rules and edge cases:**
  1. Keyboard use is complete, tested.
  2. Tables have text forms, tested.
  3. Digits follow the numeral setting, tested.
  4. Direction follows the locale, tested.
  5. Print layout is readable, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Series accessibility behavior (unit tests).
  - [ ] Series accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1175 Series export

- **Parent / sub-features:** Exam rules: Exam series.
- **What it does:** teachers export series structure.
- **Rules and edge cases:**
  1. Export holds names and exam order only, tested.
  2. No learner data is included, tested.
  3. The file names the workspace and date, tested.
  4. Export is logged, tested.
  5. The table form is the default, tested.
- **Data:** Export jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Series export behavior (unit tests).
  - [ ] Series export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
