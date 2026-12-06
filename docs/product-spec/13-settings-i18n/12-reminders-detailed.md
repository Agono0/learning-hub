# 13.12 Reminders engine (detailed entries)

**Status:** reachable - `apps/web/src/platform/reminders.ts` exists and the import graph reaches it; `packages/core/tests/reminder-schedule.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Upgrades the short RMD entries from `02-notifications-reminders-calendar-sync.md`. Anchors verified in `packages/core/src/reminders/index.ts`: `REMINDER_KINDS` (7 kinds), `reminderSettingsSchema` (enabled, quietStart and quietEnd HH:MM 24-hour regex, dailyCap int 1..10 default 3, allowedKinds), `ReminderCandidate` (kind, title, body, actionUrl, priority), `UserFacts`, `isQuietHours`, `extractTimeHHMM`, `planReminders`. RMD-010 and RMD-011 are already full entries in `03-notifications-detailed.md`.

Baseline re-checked at commit 68a0b66a on 2026-12-05 by `scripts/spec-13-manifest.py`: no mark was raised to [x]; a [ ] became [~] only where the cited module exists, because existence is not proof that the behavior was driven.

### RMD-001 Reminder targets and time zone modes

- **Parent / sub-features:** RMD (reminders). Children: RMD-010 lifecycle (03 file).
- **What it does:** a reminder points at a target (page, row, task, card set) with a time or recurrence, and a zone mode: fixed zone or follows the device.
- **Rules and edge cases:**
  1. Fixed zone fires at the wall-clock time in the named zone, wherever the device is.
  2. Follows-device recomputes the fire instant when the device zone changes, keeping the wall-clock time.
  3. The candidate type today carries title, body and actionUrl (verified `ReminderCandidate`); the target link adds targetType and targetId behind that actionUrl.
  4. A reminder whose target is deleted is cleared with a history note, never fired at a dead link (NTF-010 rule).
  5. Zone mode is chosen at creation with the current zone named, so the choice is never ambiguous later.
- **Data:** Reminder row: targetType, targetId, fireAt UTC, zoneMode, recurrence (RMD-002). New migration, number assigned at implementation, if the current tables lack the target link (verify first).
- **API and events:** Reminders handlers (`apps/web/src/server/handlers/reminders`, verified to exist).
- **UI:** Reminder editor; zone mode picker naming the current zone.
- **Repo placement:** `packages/core/src/reminders/index.ts` (existing); handlers (existing).
- **Dependencies:** NTF-010, CAL-004.
- **Acceptance:**
  - [ ] A fixed-zone reminder fires at the named zone's wall time from another zone (unit test).
  - [ ] A deleted target clears the reminder (handler test).
- **Test plan:** Unit zone math; handler.
- **Sources:** Repo code (verified shapes).
- **Baseline:** [~] at 68a0b66a `apps/web/src/server/handlers/reminders`, `packages/core/src/reminders/index.ts` exist; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** Zone names from CLDR via Intl; editor strings are catalog entries.

### RMD-002 Recurrence rules

- **Parent / sub-features:** RMD-001.
- **What it does:** recurrence supports daily, weekly on chosen days, monthly by date or weekday position, and every-N variants, with an end date or count.
- **Rules and edge cases:**
  1. Weekly recurrences honor the week-start setting (CAL-001) for 'weekdays' and 'weekend' shortcuts.
  2. Monthly by date with a day over 28 fires on the last day of short months, and says so at creation.
  3. Every-N counts from the first fire date, not from creation.
  4. End conditions: after a date, after N fires, or never; the next three fire times preview at creation.
  5. Editing a recurrence asks whether to move only future fires or rewrite history; history is never rewritten (`proposal`).
- **Data:** Recurrence fields on the reminder row (rule JSON, endDate or endCount).
- **API and events:** Reminders handlers.
- **UI:** Recurrence editor with the preview.
- **Repo placement:** Reminders module; new recurrence evaluator `packages/core/src/reminders/recurrence.ts` (new).
- **Dependencies:** RMD-001, CAL-001.
- **Acceptance:**
  - [ ] A table test covers each rule with fixtures, including a Feb 31-style date.
  - [ ] The preview matches the evaluator (test).
- **Test plan:** Unit table; UI.
- **Sources:** Our design.
- **Baseline:** [~] at 68a0b66a no cited path exists. (kept from the 37105ab pass)
- **Arabic and RTL:** Recurrence descriptions are catalog strings with plural forms (I18N-005).

### RMD-003 Date-relative reminders

- **Parent / sub-features:** RMD-001.
- **What it does:** a reminder on a date property fires relative to it: at the time, or minutes, hours or days before; changing the date moves the reminder.
- **Rules and edge cases:**
  1. Offsets are stored as minutes so every unit shares one code path.
  2. Moving the date moves the reminder by the same offset; deleting the date clears the reminder (RMD-010).
  3. A relative reminder on a time-less date anchors to the day-start hour (CAL-004).
  4. A reminder that lands in the past after a date change fires immediately with a 'moved' note, or clears, per user choice at edit time (`proposal`).
- **Data:** offsetMinutes on the reminder row (carried from RMD-010).
- **API and events:** Reminders and tasks-reminders handlers (both verified to exist).
- **UI:** Offset picker on the date control.
- **Repo placement:** Reminders module; tasks link (existing `tasks-reminders` module).
- **Dependencies:** RMD-010, CAL-004.
- **Acceptance:**
  - [ ] Moving a date by 2 days moves the reminder by 2 days (handler test).
- **Test plan:** Handler; unit.
- **Sources:** Repo code (modules verified).
- **Baseline:** [~] at 68a0b66a no cited path exists. (kept from the 37105ab pass)
- **Arabic and RTL:** Offset descriptions are plural-sensitive catalog strings.

### RMD-004 Reminders for other people

- **Parent / sub-features:** RMD-001.
- **What it does:** a reminder aimed at another person (a workspace member) needs that person's acceptance of the channel before anything fires.
- **Rules and edge cases:**
  1. The recipient gets a one-time request naming the sender, the target and the cadence.
  2. Declining blocks current and future reminders from that sender to that recipient until re-accepted.
  3. The sender sees the state (pending, accepted, declined) on the reminder, never the recipient's other settings.
  4. Recipient reminders pass the recipient's own gate: their quiet hours, cap and channel switches (NTF-001).
- **Data:** Reminder share rows with state (pending, accepted, declined).
- **API and events:** Share routes under reminders handlers; inbox entry (NTF-023).
- **UI:** Share action on the reminder; recipient request in the inbox.
- **Repo placement:** Reminders handlers; notification inbox (09-collab owns the inbox surface).
- **Dependencies:** NTF-001, NTF-023.
- **Acceptance:**
  - [ ] A pending share fires nothing (handler test).
- **Test plan:** Handler; manual two-account script.
- **Sources:** Our design.
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Request strings are catalog entries.

### RMD-005 Missed reminders

- **Parent / sub-features:** RMD-001.
- **What it does:** reminders missed while the device was off show once on next open as one grouped item, not a replay storm.
- **Rules and edge cases:**
  1. On open, missed reminders within the last 24 hours (`proposal`) group into one in-app item listing them.
  2. Time-critical missed reminders (an exam countdown milestone) show individually; the rest group (NTF-005 class decides).
  3. Missed OS notifications are not re-posted; the in-app group is the only surface.
  4. Dismissing the group marks all listed reminders acknowledged.
- **Data:** Fired-at records on reminder rows; read marker on the group.
- **API and events:** Reminders handlers.
- **UI:** Grouped missed item in the in-app inbox.
- **Repo placement:** Reminders module; inbox surface.
- **Dependencies:** NTF-001, NTF-005.
- **Acceptance:**
  - [ ] Three missed reminders yield one group (unit test).
- **Test plan:** Unit; manual with device clock tricks.
- **Sources:** Our design.
- **Baseline:** [~] at 68a0b66a no cited path exists. (kept from the 37105ab pass)
- **Arabic and RTL:** Group strings are plural-sensitive (I18N-005).

### RMD-006 Exact alarms and platform fallbacks

- **Parent / sub-features:** RMD-001.
- **What it does:** exact-timing reminders need the platform's exact-alarm permission where it exists; without it, reminders go inexact with a visible note.
- **Rules and edge cases:**
  1. Where the platform requires an exact-alarm grant (Android documents this class, per PRM-060's catalog), the app asks in context with the reason, not at install.
  2. Denied: reminders fall back to inexact delivery and the reminder list marks them 'may arrive late'.
  3. The notification time shown is always the scheduled time, even when delivery was late.
  4. Battery-optimization exemptions are explained and requested only when the user complains or enables critical reminders (PRM-060).
- **Data:** Per-device delivery-quality flag (device-local, SET-004).
- **API and events:** Platform dispatcher (`apps/web/src/platform/reminders.ts`, verified).
- **UI:** Reminder list markers; permission prompts.
- **Repo placement:** Platform dispatcher; permission catalog (11-permissions-security owns PRM-060).
- **Dependencies:** PRM-060, NTF-008, SET-004.
- **Acceptance:**
  - [ ] Denied exact alarm yields inexact scheduling with the marker (test with platform stub).
- **Test plan:** Unit with stub; manual on Android.
- **Sources:** Repo code (dispatcher verified); permission catalog per folder 11.
- **Baseline:** [~] at 68a0b66a `apps/web/src/platform/reminders.ts` exists; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** Marker and prompt strings are catalog entries.

### RMD-007 Reminder list management

- **Parent / sub-features:** RMD-001.
- **What it does:** a single list shows upcoming reminders with pause, edit and bulk delete.
- **Rules and edge cases:**
  1. The list sorts by next fire time and groups by target.
  2. Pause suspends firing without deleting; paused rows show a resume action.
  3. Bulk delete selects multiple rows and asks once with the count.
  4. The list includes shared-out reminders with their acceptance state (RMD-004).
- **Data:** Reads reminder rows.
- **API and events:** Reminders handlers.
- **UI:** Reminders page in settings or the tasks area (`unknown`: pick with folder 19).
- **Repo placement:** Reminders handlers; page (new).
- **Dependencies:** RMD-001, RMD-004.
- **Acceptance:**
  - [ ] Bulk delete removes exactly the selected rows (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Strings are catalog entries.

### RMD-020 Reminder planning and priority order

- **Parent / sub-features:** RMD-001.
- **What it does:** `planReminders` (verified) turns user facts into a prioritized candidate list; the ordering rules are fixed and tested.
- **Rules and edge cases:**
  1. Candidates carry a numeric priority (verified field); the sort order is priority then kind, fixed in a table test.
  2. A kind suppressed by allowedKinds never produces a candidate (verified schema field).
  3. A kind already sent today (sentToday, verified) does not re-plan.
  4. Facts missing for a kind (for example no untouched course data) skip that kind silently.
- **Data:** UserFacts and ReminderCandidate shapes (verified).
- **API and events:** None new.
- **UI:** None directly.
- **Repo placement:** `packages/core/src/reminders/index.ts` (existing).
- **Dependencies:** NTF-001.
- **Acceptance:**
  - [ ] Priority table test locks the order for all kind pairs.
  - [ ] sentToday suppression has a test per kind.
- **Test plan:** Unit table.
- **Sources:** Repo code (verified).
- **Baseline:** [x] at 68a0b66a `packages/core/src/reminders/index.ts` exists. Not driven. (kept from the 37105ab pass)
- **Arabic and RTL:** Candidate titles and bodies are catalog strings (I18N-001).

### RMD-021 Reminder copy comes from the catalog

- **Parent / sub-features:** RMD-020.
- **What it does:** candidate titles and bodies are message-catalog entries with plural and variable support, never string concatenation.
- **Rules and edge cases:**
  1. Counts inside reminder copy use plural syntax (I18N-005); Arabic needs all six categories (FMT-004).
  2. Variables (course title, exam title, idea title) interpolate inside isolates so bidi boundaries stay correct (LAN-003).
  3. Long titles truncate at a grapheme boundary with an ellipsis, never mid-letter.
  4. The actionUrl is a deep link per NTF-010.
- **Data:** Catalog keys per kind.
- **API and events:** None.
- **UI:** None directly.
- **Repo placement:** Reminders module; catalog (new).
- **Dependencies:** I18N-001, FMT-004, LAN-003, NTF-010.
- **Acceptance:**
  - [ ] Each kind's copy exists in en and ar catalogs (parity check).
  - [ ] A fixture with an Arabic course title inside an English body renders correctly (visual).
- **Test plan:** Parity check; visual fixture.
- **Sources:** Repo code (candidate shape verified).
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Core requirement.

### RMD-022 Click feedback loop

- **Parent / sub-features:** RMD-020.
- **What it does:** clicked reminders are recorded (clickedToday, verified) so the planner can adapt cadence and so the user can see what works.
- **Rules and edge cases:**
  1. A click records kind and time; it never records content.
  2. Kinds the user never clicks decay in priority after 30 days of sends without a click (`proposal`), and the channel row says when this happened.
  3. Clicked kinds keep their cadence.
  4. The user can reset this adaptation per channel.
- **Data:** Click records on the log (notification_log, verified).
- **API and events:** Log route.
- **UI:** Channel row note; reset action.
- **Repo placement:** Reminders module; notification center.
- **Dependencies:** NTF-001, RMD-020.
- **Acceptance:**
  - [ ] Priority decay applies after the fixture window (unit test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (clickedToday verified).
- **Baseline:** [~] at 68a0b66a no cited path exists. (kept from the 37105ab pass)
- **Arabic and RTL:** Note strings are catalog entries.

### RMD-023 Reminder settings schema validation

- **Parent / sub-features:** RMD-001.
- **What it does:** stored reminder settings validate against the schema on every load; invalid values fall back field by field.
- **Rules and edge cases:**
  1. The schema (verified) fixes quiet hours to HH:MM 24-hour and the cap to 1..10 with default 3; a value outside falls back to default with a log.
  2. The schema's cap range (1..10, default 3) conflicts with the notification prefs cap (1..30, default 8, verified in notification-center); one source must win, and the decision is recorded (also tracked in NTF-004).
  3. allowedKinds drops unknown kinds on parse (verified behavior direction) and a test locks it.
  4. A fully corrupt blob returns defaults, no throw (NTF-001 rule 5).
- **Data:** reminderSettingsSchema (verified).
- **API and events:** Settings routes.
- **UI:** Settings rows for quiet hours and cap.
- **Repo placement:** Reminders module; notification-center.
- **Dependencies:** NTF-001, NTF-004.
- **Acceptance:**
  - [ ] Each invalid field falls back independently (table test).
  - [ ] The cap conflict has a recorded decision (doc check).
- **Test plan:** Unit table.
- **Sources:** Repo code (both schemas verified).
- **Baseline:** [~] at 68a0b66a no cited path exists. (kept from the 37105ab pass)
- **Arabic and RTL:** Validation messages are catalog entries.
