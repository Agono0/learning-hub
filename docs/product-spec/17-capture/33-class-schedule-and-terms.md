# 17.33 Class schedule and terms

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover class schedules, ics import, class reminders, terms, class logs, syllabus and sharing. Core capture is 17.1 to 17.16.

### CLS-001 Class schedule link

- **Parent / sub-features:** CLS-000 schedule. Children CLS-002 to CLS-008.
- **What it does:** Captures can be linked to a class from a schedule the user enters, so lecture notes file themselves.
- **Rules and edge cases:**
  1. The schedule has class name, days, times and zone.
  2. A capture during class time suggests that class.
  3. The suggestion needs a tap.
  4. Holidays and one off changes are editable.
  5. Works offline.
  6. No calendar access is needed.
- **Data:** `classes`, migration `077` (placeholder).
- **API and events:** none.
- **UI:** a schedule page.
- **Repo placement:** `packages/core/src/capture/class-schedule.ts` (new), tests `packages/core/tests/class-schedule.test.ts` (new)
- **Dependencies:** CXS-002, TZN-001
- **Acceptance:**
  - [ ] Schedule fields.
  - [ ] Suggest by time.
  - [ ] Tap to accept.
  - [ ] No calendar needed.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CLS-002 Calendar import by file

- **Parent / sub-features:** CLS-001.
- **What it does:** A calendar file (ics) imports classes, with a preview.
- **Rules and edge cases:**
  1. Parse recurring events with limits.
  2. Preview lists classes.
  3. Unsupported rules listed.
  4. No account link required.
  5. Re import updates by uid.
  6. Zones respected.
- **Data:** import job.
- **API and events:** none.
- **UI:** an import wizard.
- **Repo placement:** `packages/core/src/capture/ics-import.ts` (new), tests `packages/core/tests/ics-import.test.ts` (new)
- **Dependencies:** CLS-001
- **Acceptance:**
  - [ ] Recurrence parsed.
  - [ ] Preview.
  - [ ] Update by uid.
  - [ ] Zones.
- **Test plan:** fixture.
- **Sources:** recurrence edge cases unverified.
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CLS-003 Class based reminders

- **Parent / sub-features:** CLS-001.
- **What it does:** Optional reminders before class to bring materials or review last notes.
- **Rules and edge cases:**
  1. Off by default.
  2. Lead time 10 minutes (proposal).
  3. Shows last notes link.
  4. Quiet hours respected.
  5. Per class toggle.
  6. Offline fires.
- **Data:** prefs.
- **API and events:** none.
- **UI:** a reminder toggle.
- **Repo placement:** `packages/core/src/capture/class-reminder.ts` (new), tests `packages/core/tests/class-reminder.test.ts` (new)
- **Dependencies:** NFH-001
- **Acceptance:**
  - [ ] Off default.
  - [ ] Lead time.
  - [ ] Last notes link.
  - [ ] Per class.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CLS-004 Class folders and archive by term

- **Parent / sub-features:** CLS-001.
- **What it does:** Classes group into terms that archive together at term end.
- **Rules and edge cases:**
  1. Term has start and end dates.
  2. Archive moves classes, not content deletion.
  3. Archived terms are searchable.
  4. Restore is possible.
  5. Term names are text.
  6. Count per term.
- **Data:** `terms`.
- **API and events:** none.
- **UI:** a term manager.
- **Repo placement:** `packages/core/src/capture/terms.ts` (new), tests `packages/core/tests/terms.test.ts` (new)
- **Dependencies:** MSC-005
- **Acceptance:**
  - [ ] Terms.
  - [ ] Archive safe.
  - [ ] Searchable.
  - [ ] Restore.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CLS-005 Attendance free class log

- **Parent / sub-features:** CLS-001.
- **What it does:** A class log lists captures per class meeting without tracking attendance.
- **Rules and edge cases:**
  1. Meetings come from the schedule.
  2. Each shows capture count.
  3. No attendance data.
  4. Missing meetings are fine.
  5. Link to items.
  6. Private.
- **Data:** derived.
- **API and events:** none.
- **UI:** a meeting list.
- **Repo placement:** `packages/core/src/capture/class-log.ts` (new), tests `packages/core/tests/class-log.test.ts` (new)
- **Dependencies:** CLS-001
- **Acceptance:**
  - [ ] Per meeting counts.
  - [ ] No attendance.
  - [ ] Links.
  - [ ] Private.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CLS-006 Syllabus capture

- **Parent / sub-features:** CLS-001.
- **What it does:** A syllabus file or text is stored with the class and key dates can be added to reminders by the user.
- **Rules and edge cases:**
  1. Stored as a source.
  2. Dates are picked by the user from text.
  3. No auto parsing promise.
  4. Dates go to reminders on confirm.
  5. Edits allowed.
  6. Shown on the class page.
- **Data:** source link.
- **API and events:** none.
- **UI:** a date picker from text.
- **Repo placement:** `packages/core/src/capture/syllabus.ts` (new), tests `packages/core/tests/syllabus.test.ts` (new)
- **Dependencies:** REF-001
- **Acceptance:**
  - [ ] Stored.
  - [ ] User picks dates.
  - [ ] Confirm.
  - [ ] On class page.
- **Test plan:** manual.
- **Sources:** auto date extraction not promised.
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CLS-007 Sharing class notes with named classmates

- **Parent / sub-features:** CLS-001.
- **What it does:** Notes for a class can be shared with named people read only, per CLN-001.
- **Rules and edge cases:**
  1. Named only.
  2. Per meeting or whole class.
  3. Revoke at once.
  4. Shared notes show author.
  5. No public link default.
  6. Notifications follow rules.
- **Data:** shares.
- **API and events:** none.
- **UI:** a share action.
- **Repo placement:** `packages/core/src/capture/class-share.ts` (new), tests `packages/core/tests/class-share.test.ts` (new)
- **Dependencies:** CLN-001
- **Acceptance:**
  - [ ] Named only.
  - [ ] Per meeting.
  - [ ] Revoke.
  - [ ] Author shown.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CLS-008 Schedule evidence table

- **Parent / sub-features:** CLS-001.
- **What it does:** A table lists schedule features with state and tests.
- **Rules and edge cases:**
  1. States verified, partial, open.
  2. Tests named.
  3. Updated per batch.
  4. Steps for open.
  5. No state without evidence.
  6. In the folder index.
- **Data:** markdown.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/capture/schedule-evidence.ts` (new), tests `packages/core/tests/schedule-evidence.test.ts` (new)
- **Dependencies:** CLS-001
- **Acceptance:**
  - [ ] Table.
  - [ ] Tests.
  - [ ] Updated.
  - [ ] Steps.
- **Test plan:** script.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
