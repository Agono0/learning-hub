# 24.66 Exam scheduling windows depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-504+). Anchors: live windows ARE-226, calendars ARE-039, timing ARE-453, notifications ARE-426.

### ARE-504 Recurring exam series

- **Parent / sub-features:** ARE-226.
- **What it does:** an exam can schedule as a series (weekly quiz, monthly mock) with per-occurrence windows generated ahead.
- **Rules and edge cases:**
  1. The series defines cadence, window length and how many occurrences generate ahead (default 4 `proposal`).
  2. Each occurrence is its own attempt scope with its own results; the series aggregates per learner.
  3. Editing the series offers apply-to-future or apply-to-all with the difference stated.
  4. Occurrences generate offline from the series config.
  5. The series shows on the exam's info screen with the next window.
- **Data:** Series rows; occurrence rows.
- **API and events:** Exam routes.
- **UI:** Series editor.
- **Repo placement:** Exam editor; exam library.
- **Dependencies:** ARE-226, ARE-453.
- **Acceptance:**
  - [ ] Occurrence generation correct (unit test).
  - [ ] Edit scope honored (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-505 Calendar integration for exam windows

- **Parent / sub-features:** ARE-504.
- **What it does:** exam windows export to device calendars (verified ics module) and update when windows move.
- **Rules and edge cases:**
  1. The export uses the verified ics module; event titles name the exam, not the content.
  2. Window changes offer re-export; the flow states the app cannot edit existing calendar events silently on all platforms (DEV-005).
  3. Reminders inside the app follow ARE-426 rules independently of the calendar export.
  4. The export screen lists exactly what fields the event carries.
  5. Series occurrences export as a recurring event where the calendar supports it, else individual events, stated.
- **Data:** Calendar export state per window.
- **API and events:** ICS module; OS calendar APIs.
- **UI:** Calendar export flow.
- **Repo placement:** Exam library; settings.
- **Dependencies:** ARE-039, ARE-426, ARE-504, DEV-005.
- **Acceptance:**
  - [ ] ICS fields correct (unit test).
  - [ ] Re-export offered on move (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (ics verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Event titles localize.

### ARE-506 Regional calendar alignment

- **Parent / sub-features:** ARE-039.
- **What it does:** series scheduling warns when generated windows land on the workspace region's stated holidays or exam-season blackouts.
- **Rules and edge cases:**
  1. Warnings come from the workspace's regional calendar config (ARE-039), user-set, never inferred.
  2. Holiday lists mark `proposal`/`[unverified]` where no fetched source exists; the workspace maintains its own list.
  3. The warning lists affected occurrences with one-tap shift suggestions.
  4. Blackouts never block scheduling; they warn, stated.
  5. The config states who maintains the holiday list (the workspace).
- **Data:** Regional calendar config per workspace.
- **API and events:** Exam routes; workspace routes.
- **UI:** Scheduling warnings.
- **Repo placement:** Exam editor; workspaces.
- **Dependencies:** ARE-039, ARE-042, ARE-504.
- **Acceptance:**
  - [ ] Warning fires on overlap (unit test).
  - [ ] Shift suggestions work (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design; regional holiday data [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-507 Window change communication

- **Parent / sub-features:** ARE-504.
- **What it does:** moving or canceling a window notifies affected learners with the old and new times, and requires a stated reason.
- **Rules and edge cases:**
  1. The notification includes both times rendered in the learner's timezone (ARE-453 rules).
  2. The reason is required free text, shown to learners.
  3. Cancellations state whether the exam returns later or not, when known.
  4. Changes log in the audit trail (ARE-170).
  5. Learners with calendar exports get the re-export prompt (ARE-505).
- **Data:** Change rows with reasons.
- **API and events:** Exam routes; notifications.
- **UI:** Change flow.
- **Repo placement:** Exam editor; notifications.
- **Dependencies:** ARE-170, ARE-426, ARE-453, ARE-505.
- **Acceptance:**
  - [ ] Reason required (handler test).
  - [ ] Both times rendered (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-508 Self-exam scheduling

- **Parent / sub-features:** ARE-231.
- **What it does:** self-exam learners schedule their own mock windows with reminders; the schedule is a planning aid, not a lock.
- **Rules and edge cases:**
  1. Scheduled mocks show in the study plan area with their reminders (RMD block).
  2. Missing a self-scheduled window carries no penalty language; the copy stays factual.
  3. Rescheduling is one action; history keeps the original plan faintly for reflection.
  4. Self-exam schedules never sync to any workspace or teacher.
  5. The feature composes with exam-prep plans (ARE-071) when both exist, with conflicts shown.
- **Data:** Self-schedule rows.
- **API and events:** Exam routes.
- **UI:** Self-schedule flow.
- **Repo placement:** Exam library; study.
- **Dependencies:** ARE-071, ARE-231, RMD-001.
- **Acceptance:**
  - [ ] No penalty copy (copy review).
  - [ ] Prep-plan conflict shown (UI test).
- **Test plan:** Copy review; UI.
- **Sources:** Repo code (exam-prep verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-509 Window capacity and stagger

- **Parent / sub-features:** ARE-226.
- **What it does:** large-cohort windows can stagger start times in bands; the learner sees their assigned band before the window.
- **Rules and edge cases:**
  1. Bands assign by workspace rule (alphabetical, random, teacher-set), stated to learners.
  2. The assigned band shows on the exam screen with its exact window.
  3. Band changes notify per ARE-507 rules.
  4. Stagger never changes exam content or timing fairness; all bands get identical conditions, stated.
  5. Offline packs (ARE-055) list the learner's band window for download planning.
- **Data:** Band assignments per occurrence.
- **API and events:** Exam routes; workspace routes.
- **UI:** Band displays.
- **Repo placement:** Exam library; workspaces.
- **Dependencies:** ARE-055, ARE-226, ARE-504, ARE-507.
- **Acceptance:**
  - [ ] Band shown pre-window (UI test).
  - [ ] Identical conditions enforced by config (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
