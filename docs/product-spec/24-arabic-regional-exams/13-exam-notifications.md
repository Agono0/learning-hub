# 24.13 Exam notifications and reminders (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-158+). Anchors: notification-center module (verified 12 channels and decision pipeline, per folder 13 file 06), reminders module (verified REMINDER_KINDS and reminderSettingsSchema), `ics.ts` (verified). Channel behavior details live in folder 13; this file covers exam-specific notification rules only.

### ARE-158 Exam countdown notifications

- **Parent / sub-features:** NTF-020 block (channels).
- **What it does:** the exam date emits countdown notifications at learner-chosen milestones through the existing reminder channel.
- **Rules and edge cases:**
  1. Milestones are learner-chosen from 30, 14, 7, 3, 1 days and same-day morning; none are on by default beyond 7 and 1 (`proposal`).
  2. Each notification names the exam and days left, computed in the user's zone (CAL-024).
  3. Milestone computation uses the exam date's zone when the exam has a venue zone (ARE-083).
  4. Archived exams (ARE-082) emit nothing.
- **Data:** Reminder rows keyed to the exam date.
- **API and events:** Reminders module (existing).
- **UI:** Milestone picker on the exam row.
- **Repo placement:** Reminders module; exams area.
- **Dependencies:** ARE-037, ARE-082, ARE-083, CAL-024, RMD-001.
- **Acceptance:**
  - [ ] Each milestone fires once per exam (unit test with a fake clock).
- **Test plan:** Unit; manual.
- **Sources:** Repo code (reminders module verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Days-left strings use plural forms (I18N-005).

### ARE-159 Result-ready notification

- **Parent / sub-features:** ARE-158.
- **What it does:** when a graded attempt lands, the learner gets one notification; no repeats, no spoilers in the banner.
- **Rules and edge cases:**
  1. The banner says the result is ready and names the exam; the score shows only inside the app.
  2. Teacher-graded attempts notify when the teacher publishes (ARE-048 flow).
  3. The notification deep-links to the statistics page (ARE-142).
  4. Quiet hours (NTF block) suppress the banner, not the state.
- **Data:** Attempt rows (existing concept).
- **API and events:** Notification-center (existing).
- **UI:** Banner; deep link.
- **Repo placement:** Notification-center; exams area.
- **Dependencies:** ARE-048, ARE-142, NTF-001.
- **Acceptance:**
  - [ ] One attempt produces exactly one notification (handler test).
- **Test plan:** Handler; unit.
- **Sources:** Repo code (notification-center verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Banner strings are catalog entries.

### ARE-160 Exam-day quiet mode suggestion

- **Parent / sub-features:** ARE-158.
- **What it does:** on exam day the app offers to silence non-critical channels until a chosen time; it never silences on its own.
- **Rules and edge cases:**
  1. The offer appears in the morning-of notification and on the exam row; accepting sets a temporary quiet window.
  2. The window ends at the chosen time or when the exam passes, whichever is first.
  3. Critical reminders the learner marked (RMD kinds) still fire; the offer says which.
  4. The suggestion never repeats more than once per exam.
- **Data:** Temporary quiet window rows.
- **API and events:** Notification-center decisions (existing).
- **UI:** Offer sheet; window picker.
- **Repo placement:** Notification-center; exams area.
- **Dependencies:** ARE-158, RMD-010.
- **Acceptance:**
  - [ ] The window ends at the earlier of the two conditions (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (decision pipeline verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Offer strings are catalog entries.

### ARE-161 Teacher nudge rules

- **Parent / sub-features:** ARE-008.
- **What it does:** teachers get adherence nudges for their shared exams, throttled so a class never becomes spam.
- **Rules and edge cases:**
  1. A nudge fires when a member's adherence stays under the ARE-138 threshold for 7 days; per member, at most one nudge per 7 days.
  2. Aggregate digests (ARE-038) go weekly at most, batched per exam.
  3. The teacher turns nudges off per exam; members are never notified about the teacher's settings.
  4. All nudges respect the teacher's channel settings (NTF block).
- **Data:** Nudge state rows. New migration, number assigned at implementation.
- **API and events:** Notification-center; share routes.
- **UI:** Nudge toggle per shared exam.
- **Repo placement:** Notification-center; share area.
- **Dependencies:** ARE-008, ARE-038, ARE-138.
- **Acceptance:**
  - [ ] Throttle windows hold under a fixture of repeated misses (unit test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (notification-center).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digest strings are catalog entries with plural forms.

### ARE-162 Pack update notices

- **Parent / sub-features:** ARE-086.
- **What it does:** when a downloaded exam pack's source changes, the learner gets one notice per pack with the choice to refresh or keep.
- **Rules and edge cases:**
  1. The notice names the pack and what changed class it is (questions, answers, metadata), never a diff of content.
  2. Keeping the old pack is always offered and never penalized.
  3. Notices batch: several packs changed together produce one grouped notice.
  4. Offline devices get the notice on next sync, marked with its original date.
- **Data:** Pack version rows (ARE-086 block).
- **API and events:** Notification-center.
- **UI:** Pack notice with refresh or keep.
- **Repo placement:** Offline packs area; notification-center.
- **Dependencies:** ARE-086, ARE-094.
- **Acceptance:**
  - [ ] Three changed packs produce one grouped notice (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (pack concept).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Notice strings are catalog entries.

### ARE-163 Planner drift nudge

- **Parent / sub-features:** ARE-138.
- **What it does:** the adherence drift banner can also notify once per week when drift persists, learner-controlled.
- **Rules and edge cases:**
  1. The nudge fires only while the drift condition holds and at most once per 7 days per exam.
  2. It links the rescale action (ARE-138), not just the plan page.
  3. Turning off planner nudges keeps the in-app banner; the two are separate controls.
  4. No nudge fires after the exam date.
- **Data:** Nudge state rows.
- **API and events:** Notification-center; prep plan route.
- **UI:** Planner nudge toggle.
- **Repo placement:** Exam-prep module; notification-center.
- **Dependencies:** ARE-134, ARE-138, ARE-158.
- **Acceptance:**
  - [ ] The once-per-7-days cap holds across app restarts (unit test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (modules verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-164 ICS subscription interplay

- **Parent / sub-features:** ARE-080.
- **What it does:** exam dates published to the calendar feed (verified `ics.ts`) do not double-notify: calendar alerts and app reminders stay independent and the settings say so.
- **Rules and edge cases:**
  1. The feed's events carry no app-controlled alerts; calendar apps apply their own defaults.
  2. The export screen states that calendar reminders follow the calendar app's settings.
  3. Removing an exam updates the feed; already-imported calendar copies follow the calendar app's update rules.
  4. The feed never includes results or adherence, dates only.
- **Data:** ICS feed output (existing).
- **API and events:** ICS route (existing).
- **UI:** Feed settings note.
- **Repo placement:** `ics.ts` (existing); exams area.
- **Dependencies:** ARE-037, ARE-080.
- **Acceptance:**
  - [ ] Feed events contain date fields only, no result data (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (`ics.ts` verified).
- **Baseline:** [~] feed exists; [ ] interplay notes.
- **Arabic and RTL:** Event titles follow the feed locale setting (CAL-024).

### ARE-165 Simulation session reminders

- **Parent / sub-features:** ARE-158.
- **What it does:** a learner pins a recurring simulation slot (for example every Saturday at 10) as a reminder through the existing reminder kinds.
- **Rules and edge cases:**
  1. The reminder uses the recurring reminder kind (verified REMINDER_KINDS) with the learner's zone.
  2. Skip-for-today and stop are one tap; skipping never adjusts the plan (ARE-134) by itself.
  3. The reminder deep-links to a ready-to-start simulation with the last-used settings (ARE-010).
  4. Completing a simulation before the reminder fires cancels that day's reminder.
- **Data:** Reminder rows (existing module).
- **API and events:** Reminders module.
- **UI:** Slot picker on the exam row.
- **Repo placement:** Reminders module; exam-sim.
- **Dependencies:** ARE-010, ARE-134, RMD-001.
- **Acceptance:**
  - [ ] A completed session suppresses that day's reminder (unit test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (reminders verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
