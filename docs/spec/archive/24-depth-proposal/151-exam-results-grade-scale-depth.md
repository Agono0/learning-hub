# 24.151 Exam results grade scale depth (detailed entries)

Header: repo checked at commit 4b77123. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1014+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1014 Grade scale definition

- **Parent / sub-features:** Exam rules: Grade scale.
- **What it does:** a teacher defines how scores map to bands or letters.
- **Rules and edge cases:**
  1. Scales are per workspace, tested.
  2. Bands have names and lower limits, tested.
  3. The editor shows a preview, tested.
  4. Scales version with changes, tested.
  5. Changes never rewrite released results without a teacher action, tested.
- **Data:** Scale rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Grade scale definition behavior (unit tests).
  - [ ] Grade scale definition display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1015 Scale display

- **Parent / sub-features:** Exam rules: Grade scale.
- **What it does:** learners see their band next to the score if the teacher allows.
- **Rules and edge cases:**
  1. Display is a teacher choice, tested.
  2. Digits follow the numeral setting, tested.
  3. Band names are text, tested.
  4. No ranking of learners, tested.
  5. Small groups hide distribution (see score distribution), tested.
- **Data:** Display flags.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Scale display behavior (unit tests).
  - [ ] Scale display display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1016 Scale per exam

- **Parent / sub-features:** Exam rules: Grade scale.
- **What it does:** an exam picks one scale.
- **Rules and edge cases:**
  1. The scale is shown in the exam settings, tested.
  2. Changing it needs a confirm, tested.
  3. The change is logged, tested.
  4. Archived exams (ARE-474) keep their scale, tested.
  5. Duplication (ARE-379) copies the scale reference, tested.
- **Data:** Scale links.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Scale per exam behavior (unit tests).
  - [ ] Scale per exam display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1017 Scale rounding

- **Parent / sub-features:** Exam rules: Grade scale.
- **What it does:** rounding follows one fixed rule.
- **Rules and edge cases:**
  1. The rule is stated in the editor, tested.
  2. Boundaries are inclusive at the lower limit, tested.
  3. Rounding happens once at the end, tested.
  4. Review (ARE-744) shows raw and band, tested.
  5. Tests cover boundaries, tested.
- **Data:** Rounding rule.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Scale rounding behavior (unit tests).
  - [ ] Scale rounding display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1018 Scale accessibility

- **Parent / sub-features:** Exam rules: Grade scale.
- **What it does:** scale screens work with every input method.
- **Rules and edge cases:**
  1. Labelled fields, tested.
  2. Keyboard use is complete, tested.
  3. Tables have text forms, tested.
  4. Direction follows the locale, tested.
  5. Print layout is readable, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Scale accessibility behavior (unit tests).
  - [ ] Scale accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1019 Grade scale export

- **Parent / sub-features:** Exam rules: Grade scale.
- **What it does:** teachers export their scales.
- **Rules and edge cases:**
  1. Export holds names and limits only, tested.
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
  - [ ] Grade scale export behavior (unit tests).
  - [ ] Grade scale export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
