# 13.3 Notifications, reminders and time zones (full template entries)

**Status:** reachable - `apps/web/app/notifications/page.tsx` exists and the import graph reaches it; `apps/web/tests/task-reminders-dialog.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/gap6-notifications-reminders-calendar.md` and `../research/gap6b-notifications-calendar-timezones.md` (docs only, provisional, vendor timing not measured). This file upgrades NTF-001, NTF-003, NTF-004 and RMD-001..005 from `02-notifications-reminders-calendar-sync.md` to the full template. The older short versions stay there as the id list.

Baseline re-checked at commit 68a0b66a on 2026-12-05 by `scripts/spec-13-manifest.py`: no mark was raised to [x]; a [ ] became [~] only where the cited module exists, because existence is not proof that the behavior was driven.

### NTF-001 Single delivery gate with fixed precedence

- **Parent / sub-features:** NTF (notification center). Children: NTF-002 history feed, NTF-003 quiet hours, NTF-004 daily cap.
- **What it does:** every notification, from any channel, passes one function that returns one decision. The user sees delivered items in the OS or in-app, and every suppressed item in the history feed with a plain reason.
- **Rules and edge cases:**
  1. Order of checks is master switch, do-not-disturb, quiet hours, channel switch, daily cap. The first failing check names the decision.
  2. A master switch off means the app never contacts the OS for any channel.
  3. A channel with `viaOs` false still shows in-app and does not count toward the OS cap.
  4. Unknown channel ids in stored prefs are dropped by the parser.
  5. A malformed stored prefs blob falls back to defaults and does not throw.
- **Data:** `user_settings.notification_prefs` JSON (`notificationPrefsSchema`: masterEnabled, channels[id].enabled and viaOs, quietHours {enabled,start,end}, dailyCap 1..30 default 8, doNotDisturbUntil ISO or null). Append-only ledger table `notification_log`. No new migration needed.
- **API and events:** `apps/web/src/server/handlers/notifications/prefs/route.ts` and `.../log/route.ts`. Decisions: deliver, suppress_master, suppress_dnd, suppress_quiet_hours, suppress_channel, suppress_cap.
- **UI:** `apps/web/app/notifications/page.tsx`, grouped by category (reviews, focus, curriculum, system). States: master off banner, DND countdown, empty history, permission denied (links to the permission center).
- **Repo placement:** logic `packages/core/src/notification-center/index.ts` (`evaluateDelivery`, `deliverViaOs`), repo `packages/db/src/repos/notification-center.ts`, client dispatcher `apps/web/src/platform/reminders.ts`. Tests: `packages/core/tests/notification-center.test.ts`, `apps/web/tests/notifications-api.test.ts`.
- **Dependencies:** PRM-060 permission catalog, CAL-004 time zone, `reminders/index.ts` `isQuietHours`.
- **Acceptance:**
  - [x] Six decisions and human reasons exist.
  - [ ] A table test fixes the precedence for every pair of simultaneous conditions (15 pairs) and asserts the reported reason.
  - [ ] A malformed prefs blob test asserts defaults and no throw.
  - [ ] The history feed shows the reason text for every non-deliver decision.
- **Test plan:** unit table test in `notification-center.test.ts`; handler test for prefs round trip; manual: turn on DND and trigger a review reminder, expect a history row with the DND reason.
- **Sources:** repo code (verified); Capacities and Craft reminder docs in gap6b, unverified for delivery timing.
- **Baseline:** [~] at 68a0b66a `apps/web/src/server/handlers/notifications/prefs/route.ts`, `apps/web/app/notifications/page.tsx`, `packages/core/src/notification-center/index.ts` exist; the entry cites its own test `packages/core/tests/notification-center.test.ts`, not run. (kept from the 37105ab pass)
- **Arabic and RTL:** reasons and channel names are user-facing strings and need Arabic translations (LAN-001). The feed lays out in RTL with logical properties (LAN-002). Times shown follow the numeral setting (LAN-006).

### NTF-003 Quiet hours across midnight and time zone changes

- **Parent / sub-features:** NTF-001. Children: none.
- **What it does:** between the start and end times (default 22:00 to 08:00) OS notifications are held back. The window follows the user's chosen time zone.
- **Rules and edge cases:**
  1. A window where start is later than end crosses midnight.
  2. A window where start equals end is treated as disabled, not as 24 hours. `[unverified]` confirm current behavior in `isQuietHours`.
  3. On a daylight change day the wall clock times stay fixed, so the window is 22:00 to 08:00 local wall time even if the real duration is 9 or 11 hours.
  4. A travel time zone change moves the window with the device when the zone mode is "follows device".
- **Data:** `quietHours` in the prefs JSON; legacy `reminders_quiet_start` and `reminders_quiet_end` columns in `user_settings` (both exist, so decide which one wins and migrate, new migration 040 if needed).
- **API and events:** prefs route as in NTF-001.
- **UI:** time pickers in the notifications page, with a plain note "ends tomorrow morning".
- **Repo placement:** `packages/core/src/reminders/index.ts` (`isQuietHours` at line 76), `packages/core/src/notification-center/index.ts`, `localDayBoundsIso`. Tests in `packages/core/tests/reminders.test.ts`.
- **Dependencies:** CAL-004 named time zone.
- **Acceptance:**
  - [x] `isQuietHours(timeStr, quietStart, quietEnd)` exists.
  - [ ] Tests for 22:00 to 08:00 at 21:59, 22:00, 07:59, 08:00.
  - [ ] Tests for the two daylight change days of one zone that has them.
  - [ ] A decision recorded on which of the two stored quiet-hour sources wins.
- **Test plan:** unit; manual: set quiet hours to now plus 1 minute and check suppression.
- **Sources:** repo code (verified).
- **Baseline:** [~] at 68a0b66a `packages/core/src/reminders/index.ts`, `packages/core/src/notification-center/index.ts`, `packages/core/tests/reminders.test.ts` exist; the entry cites its own test `packages/core/tests/reminders.test.ts`, not run. (kept from the 37105ab pass)
- **Arabic and RTL:** time input uses the chosen numerals; no direction-specific logic.

### NTF-004 Daily cap with a summary item

- **Parent / sub-features:** NTF-001.
- **What it does:** after the daily cap (default 8, user range 1 to 30) is reached, further OS notifications are held. The user gets one in-app summary of what was held.
- **Rules and edge cases:**
  1. The day boundary uses the user's time zone and optional day-start hour (CAL-004).
  2. In-app only items do not count.
  3. Time-sensitive channels may bypass the cap but never DND (NTF-005, `[unverified]`).
  4. The legacy `reminders_daily_cap` column default is 3, while the prefs default is 8. One must win and the other must be removed.
- **Data:** `dailyCap` in prefs JSON; `notification_log` rows counted via `localDayBoundsIso`.
- **API and events:** log route returns today's count.
- **UI:** cap field with the held-count summary card in the notifications page.
- **Repo placement:** `packages/core/src/notification-center/index.ts`, `packages/db/src/repos/notification-center.ts`. Tests: `notification-center.test.ts`.
- **Dependencies:** NTF-001, CAL-004.
- **Acceptance:**
  - [x] Cap suppression exists as `suppress_cap`.
  - [ ] One summary item appears when the first item is held, and is not repeated per held item.
  - [ ] A test resolves the cap default conflict (3 versus 8).
  - [ ] Day rollover test across a daylight change.
- **Test plan:** unit and handler; manual: set cap to 1, trigger two reminders.
- **Sources:** repo code (verified, conflicting defaults found in `schema.ts` line 1311 and `notification-center/index.ts`).
- **Baseline:** [~] at 68a0b66a `packages/core/src/notification-center/index.ts`, `packages/db/src/repos/notification-center.ts` exist; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** numerals per LAN-006.

### RMD-010 Reminder lifecycle follows its task or date

- **Parent / sub-features:** RMD (reminders). Children: RMD-011 reminder versus deadline.
- **What it does:** a reminder attached to a task or date value is created, moved, cleared and restored together with that task or date.
- **Rules and edge cases:**
  1. Completing the task clears its pending reminder, and retracts a reminder already shown where the platform allows.
  2. Reopening the task restores the reminder if its time is still in the future.
  3. A recurring task moves the reminder to the next occurrence.
  4. Changing the date moves the reminder by the same relative offset.
  5. Deleting the task deletes the reminder, and a restore from trash (HIS-001) restores it.
  6. A time-less date fires at a default time of day (proposal: 09:00, user setting).
- **Data:** reminder row with `targetType`, `targetId`, `offsetMinutes`, `fireAt` UTC, `zoneMode` (fixed or device), `state` (pending, fired, cleared). New migration 040 `reminder-targets` if the current tables do not carry a target link. `unknown`: verify the current reminders schema before writing the migration.
- **API and events:** `apps/web/src/server/handlers/reminders` and `.../tasks-reminders` routes (both exist). Events: reminder.created, reminder.moved, reminder.cleared.
- **UI:** reminder chip on task rows, `task-reminders-dialog` (test file `apps/web/tests/task-reminders-dialog.test.ts` exists).
- **Repo placement:** `packages/core/src/tasks/` for the task link, `packages/core/src/reminders/index.ts`, test `packages/core/tests/tasks-reminders.test.ts`.
- **Dependencies:** HIS-001, CAL-001, NTF-001.
- **Acceptance:**
  - [ ] Each of the six rules has a test.
  - [~] Task reminders exist (`tasks-reminders` module and test).
  - [ ] Restore from trash restores the reminder.
- **Test plan:** unit per rule; handler test for complete and reopen; manual script on a device with the app closed.
- **Sources:** Capacities reminders https://docs.capacities.io/reference/reminders and Craft reminders https://support.craft.do/en/plan-and-do/reminders (provisional, vendor-described, not tested); repo code verified.
- **Baseline:** [~] at 68a0b66a `apps/web/src/server/handlers/reminders`, `apps/web/tests/task-reminders-dialog.test.ts`, `packages/core/src/tasks` exist; the entry cites its own test `apps/web/tests/task-reminders-dialog.test.ts`, not run. (kept from the 37105ab pass)
- **Arabic and RTL:** date pickers honor week start and optional Hijri display (CAL-003); reminder text uses `dir="auto"`.

### RMD-011 Reminder is separate from a deadline

- **Parent / sub-features:** RMD-010.
- **What it does:** a deadline or schedule date never notifies by itself. A reminder is a separate attachment the user adds. The UI makes the difference clear.
- **Rules and edge cases:**
  1. Setting a due date shows a one-line offer "Add a reminder", off by default.
  2. Overdue state is shown in lists without sending anything.
  3. Notification settings explain this once.
- **Data:** no new fields; reminder rows carry the link.
- **API and events:** none new.
- **UI:** task date control with an optional reminder row.
- **Repo placement:** task date UI in `apps/web/src/components` (find the task row component: `unknown`), core `tasks/`.
- **Dependencies:** RMD-010.
- **Acceptance:**
  - [ ] Setting a due date alone sends nothing (test).
  - [ ] The offer is visible and dismissible.
- **Test plan:** UI test, manual.
- **Sources:** Capacities https://docs.capacities.io/reference/reminders and Craft https://support.craft.do/en/plan-and-do/reminders, both say deadlines do not notify. Provisional.
- **Baseline:** [~] at 68a0b66a `apps/web/src/components` exists; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** no direction-specific behavior beyond date picker rules.

### CAL-030 Document and account time zones

- **Parent / sub-features:** CAL (calendar and time). Related: CAL-004.
- **What it does:** each user has a time zone (auto-detected, overridable). Dates with times store a UTC instant and a zone id. Shared pages show times in the viewer's zone and can show the author's zone.
- **Rules and edge cases:**
  1. Changing the zone offers two choices: convert times (same instant, new wall clock) or keep times (same wall clock, new instant). The choice is shown with an example before applying.
  2. Automations keep wall-clock values in the owner's zone (AUT-001).
  3. Comment and history timestamps show in the viewer's zone.
  4. All-day dates carry no zone and never shift (CAL-024).
- **Data:** `userSettings.timezone` (`unknown`: verify the column, search `schema.ts` before migration), per date value `zoneId`.
- **API and events:** settings route.
- **UI:** zone setting in Language and region (SET-001), conversion dialog.
- **Repo placement:** core helper near `packages/core/src/ics.ts`, `localDayBoundsIso` in notification-center.
- **Dependencies:** CAL-001, CAL-004, HIS-035.
- **Acceptance:**
  - [ ] Convert versus keep tests across two zones with different daylight rules.
  - [ ] All-day date shows the same calendar day in zones behind and ahead of UTC.
- **Test plan:** unit with fixed instants; manual with a device zone change.
- **Sources:** gap6b section on Coda time zones (provisional, vendor-described): see the research file. Not adopted as our behavior.
- **Baseline:** [~] at 68a0b66a `packages/core/src/ics.ts` exists; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** Hijri secondary calendar display (CAL-003), numerals (LAN-006).
