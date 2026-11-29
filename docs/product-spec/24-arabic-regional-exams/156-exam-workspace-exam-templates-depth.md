# 24.156 Exam workspace exam templates depth (detailed entries)

Header: repo checked at commit ab32b18. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1044+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1044 Template from exam

- **Parent / sub-features:** Exam rules: Exam templates.
- **What it does:** a teacher saves an exam as a template.
- **Rules and edge cases:**
  1. Templates hold structure and settings, not learner data, tested.
  2. Templates are private to the teacher, tested.
  3. Names are unique per teacher, tested.
  4. Templates version with changes (ARE-378), tested.
  5. Deleting a template keeps exams made from it, tested.
- **Data:** Template rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Template from exam behavior (unit tests).
  - [ ] Template from exam display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1045 Exam from template

- **Parent / sub-features:** Exam rules: Exam templates.
- **What it does:** a new exam starts from a template.
- **Rules and edge cases:**
  1. Creation copies structure and settings, tested.
  2. The copy is a separate exam, tested.
  3. The source template is noted, tested.
  4. Duplication rules from ARE-379 apply to media, tested.
  5. The editor outline (ARE-419) shows the copy, tested.
- **Data:** Creation log.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Exam from template behavior (unit tests).
  - [ ] Exam from template display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1046 Template sharing

- **Parent / sub-features:** Exam rules: Exam templates.
- **What it does:** a teacher shares a template with co-teachers.
- **Rules and edge cases:**
  1. Sharing names the co-teachers, tested.
  2. Shared copies are independent, tested.
  3. Sharing can be revoked, tested.
  4. Substitutes (ARE-846) see only given ones, tested.
  5. No cross-workspace sharing (ARE-585), tested.
- **Data:** Share records.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Template sharing behavior (unit tests).
  - [ ] Template sharing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1047 Template content limits

- **Parent / sub-features:** Exam rules: Exam templates.
- **What it does:** templates exclude private notes and results.
- **Rules and edge cases:**
  1. Teacher notes are excluded unless chosen, tested.
  2. Results and attempts are never included, tested.
  3. Schedules are cleared, tested.
  4. Group assignments are cleared, tested.
  5. The save screen lists what is included, tested.
- **Data:** Include flags.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Template content limits behavior (unit tests).
  - [ ] Template content limits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1048 Template accessibility

- **Parent / sub-features:** Exam rules: Exam templates.
- **What it does:** the template library works with every input method.
- **Rules and edge cases:**
  1. Labelled fields, tested.
  2. Keyboard use is complete, tested.
  3. Search is available, tested.
  4. Drafts survive a refresh, tested.
  5. Direction follows the locale, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Template accessibility behavior (unit tests).
  - [ ] Template accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1049 Template export

- **Parent / sub-features:** Exam rules: Exam templates.
- **What it does:** teachers export their templates.
- **Rules and edge cases:**
  1. Export holds structure and settings only, tested.
  2. No learner data is included, tested.
  3. The file names the workspace and date, tested.
  4. Export is logged, tested.
  5. Large exports run in the background, tested.
- **Data:** Export jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Template export behavior (unit tests).
  - [ ] Template export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
