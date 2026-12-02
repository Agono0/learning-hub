# 24.171 Exam workspace invigilator checklist depth (detailed entries)

Header: repo checked at commit dce52e5. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1134+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1134 Checklist template

- **Parent / sub-features:** Exam rules: Invigilator checklist.
- **What it does:** a teacher builds a short checklist for the person supervising a sitting.
- **Rules and edge cases:**
  1. Items are short text, tested.
  2. Up to twenty items, tested.
  3. Templates are private to the teacher, tested.
  4. Templates version with the exam (ARE-378), tested.
  5. The editor outline (ARE-419) links to the checklist, tested.
- **Data:** Checklist rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Checklist template behavior (unit tests).
  - [ ] Checklist template display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1135 Checklist during a sitting

- **Parent / sub-features:** Exam rules: Invigilator checklist.
- **What it does:** the supervisor ticks items.
- **Rules and edge cases:**
  1. Ticks carry a time, tested.
  2. The list is visible to teachers only, tested.
  3. No learner data is stored in ticks, tested.
  4. Ticks can be undone, tested.
  5. Large screens and paper print are both supported, tested.
- **Data:** Tick rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Checklist during a sitting behavior (unit tests).
  - [ ] Checklist during a sitting display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1136 Checklist assignment

- **Parent / sub-features:** Exam rules: Invigilator checklist.
- **What it does:** the checklist goes to a named supervisor.
- **Rules and edge cases:**
  1. Supervisors are workspace teachers or substitutes (ARE-846), tested.
  2. Assignment is a deliberate action, tested.
  3. Assignment is logged, tested.
  4. The supervisor sees only the checklist and the roster status, tested.
  5. Revoked access ends at once, tested.
- **Data:** Assignment rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Checklist assignment behavior (unit tests).
  - [ ] Checklist assignment display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1137 Checklist and accessibility

- **Parent / sub-features:** Exam rules: Invigilator checklist.
- **What it does:** the checklist works with every input method.
- **Rules and edge cases:**
  1. Labelled checkboxes, tested.
  2. Keyboard use is complete, tested.
  3. Large text works, tested.
  4. Direction follows the locale, tested.
  5. Print layout is readable, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Checklist and accessibility behavior (unit tests).
  - [ ] Checklist and accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1138 Checklist history

- **Parent / sub-features:** Exam rules: Invigilator checklist.
- **What it does:** completed checklists stay for a set period.
- **Rules and edge cases:**
  1. Retention follows the workspace rule, tested.
  2. Teachers can view past checklists, tested.
  3. Deleting the exam deletes its checklists, tested.
  4. No cross-workspace use (ARE-585), tested.
  5. Exports follow role limits, tested.
- **Data:** Retention rule.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Checklist history behavior (unit tests).
  - [ ] Checklist history display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1139 Checklist export

- **Parent / sub-features:** Exam rules: Invigilator checklist.
- **What it does:** teachers export their checklist templates.
- **Rules and edge cases:**
  1. Export holds template text only, tested.
  2. No learner data is included, tested.
  3. The file names the workspace and date, tested.
  4. Export is logged, tested.
  5. The text form is the default, tested.
- **Data:** Export jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Checklist export behavior (unit tests).
  - [ ] Checklist export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
