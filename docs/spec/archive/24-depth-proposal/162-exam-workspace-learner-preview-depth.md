# 24.162 Exam workspace learner preview depth (detailed entries)

Header: repo checked at commit b0b8e40. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1080+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1080 Preview as learner

- **Parent / sub-features:** Exam rules: Learner preview.
- **What it does:** a teacher previews an exam as a learner sees it.
- **Rules and edge cases:**
  1. Preview uses no real attempt, tested.
  2. Preview never writes results, tested.
  3. Preview shows timers and rules, tested.
  4. Preview uses the current draft or a chosen version (ARE-378), tested.
  5. The editor outline (ARE-419) links to preview, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Preview as learner behavior (unit tests).
  - [ ] Preview as learner display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1081 Preview with accommodations

- **Parent / sub-features:** Exam rules: Learner preview.
- **What it does:** the preview can apply an accommodation set.
- **Rules and edge cases:**
  1. Time extension and text size apply, tested.
  2. The teacher picks the set, tested.
  3. No learner data is used, tested.
  4. The preview labels the set, tested.
  5. Tests cover each set, tested.
- **Data:** Preview config.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Preview with accommodations behavior (unit tests).
  - [ ] Preview with accommodations display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1082 Preview in each locale

- **Parent / sub-features:** Exam rules: Learner preview.
- **What it does:** the preview shows each language and direction.
- **Rules and edge cases:**
  1. A language switch applies, tested.
  2. Direction mirrors correctly, tested.
  3. Missing translations are flagged, tested.
  4. Digits follow the numeral setting, tested.
  5. Tests cover both locales, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Preview in each locale behavior (unit tests).
  - [ ] Preview in each locale display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1083 Preview sharing

- **Parent / sub-features:** Exam rules: Learner preview.
- **What it does:** a teacher can share a preview link with a co-teacher.
- **Rules and edge cases:**
  1. Links name the co-teacher, tested.
  2. Links expire after a set time, tested.
  3. Links are revocable, tested.
  4. Substitutes (ARE-846) can preview only where allowed, tested.
  5. No external links, tested.
- **Data:** Link records.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Preview sharing behavior (unit tests).
  - [ ] Preview sharing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1084 Preview accessibility

- **Parent / sub-features:** Exam rules: Learner preview.
- **What it does:** the preview works with every input method.
- **Rules and edge cases:**
  1. Keyboard use is complete, tested.
  2. Screen readers work as for learners, tested.
  3. A banner says it is a preview, tested.
  4. Exit is always visible, tested.
  5. Direction follows the locale, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Preview accessibility behavior (unit tests).
  - [ ] Preview accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1085 Preview export

- **Parent / sub-features:** Exam rules: Learner preview.
- **What it does:** teachers export a preview as a printable copy.
- **Rules and edge cases:**
  1. The copy is a paper form, tested.
  2. It shows no key, tested.
  3. It follows the chosen locale, tested.
  4. Export is logged, tested.
  5. Large exports run in the background, tested.
- **Data:** Export jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Preview export behavior (unit tests).
  - [ ] Preview export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
