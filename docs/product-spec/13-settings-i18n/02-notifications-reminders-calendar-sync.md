# 13.2 Notifications, reminders, calendar sync and time zones

Baseline checked at commit 37105ab. `[x]` exists, `[~]` partial, `[ ]` not built, `[unverified]` not backed by research. Research input: `../research/gap6-notifications-reminders-calendar.md` (docs only, overlaps earlier Notion and gap 3 notes, delivery times and caps not tested). Entries are tests for our design.

## 13.2.0 What the repo has today

- `packages/core/src/notification-center/index.ts`: 12 channels (review_due, streak_saver, break_reminder, curriculum_nudge, idea_resurface, friction_checkin, exam_countdown, focus_complete, break_complete, max_focus, achievement, league) in 4 categories (reviews, focus, curriculum, system), per-channel `enabled` and `viaOs`, a master switch, quiet hours (default 22:00 to 08:00), a daily cap (default 8, range 1 to 30) and a do-not-disturb timestamp with presets 1h, 3h and until tomorrow morning.
- `evaluateDelivery` returns one of six decisions (deliver, suppress_master, suppress_dnd, suppress_quiet_hours, suppress_channel, suppress_cap) with a human reason for the history feed. A notification log entry schema exists.
- `packages/core/src/reminders/index.ts`: seven reminder kinds and quiet-hours settings.
- The permission catalog has notifications, push, exact alarms and battery optimization (PRM-060).
- `ics.ts` imports and exports ICS. Two-way calendar sync does not exist.

## Delivery rules

- **NTF-001** One gate decides every delivery, and its decision order is fixed and tested: master, do not disturb, quiet hours, channel, cap.
  - [x] The six decisions exist.
  - [ ] A table test fixes the precedence when several apply at once and checks the reason shown.
- **NTF-002** Suppressed notifications are never silent. The history feed shows each with its reason.
  - [x] Reasons exist in `DELIVERY_DECISION_REASON`.
  - [ ] The feed keeps entries for a stated number of days.
- **NTF-003** Quiet hours that cross midnight are handled, and the window follows the user's chosen time zone (CAL-004), including on daylight changes.
  - [~] `isQuietHours` exists. Add tests for 22:00 to 08:00 on the two daylight-change days of a zone that has them.
- **NTF-004** Daily cap counts only OS deliveries. A cap hit shows a single in-app summary instead of a burst.
  - [~] Cap counted via `deliveredToday`. Add the summary behavior.
- **NTF-005** Time-sensitive channels (a running focus timer end, an exam in under an hour) are a separate class that can opt out of the cap but never out of do-not-disturb. `[unverified]` whether to allow cap bypass.
- **NTF-006** Per-channel schedule: each channel can have its own allowed hours inside the global quiet hours. `[unverified]` demand.
- **NTF-007** Every channel entry in the center states what it sends, how often at most, and what is lost when off.
- **NTF-008** Delivery on a device that has not granted OS permission falls back to in-app and says so (PRM-060).
- **NTF-009** A notification can be snoozed, and snooze counts once toward the cap.
- **NTF-010** Deep link: tapping a notification opens the exact review queue, card, page or task, and a missing target (deleted item) opens a clear message, not a blank screen.

## Collaboration notifications (for when sharing exists)

- **NTF-020** Mentions notify only people who can access the page. Mentioning someone without access prompts to share first, and the prompt states the role being granted (PRM-012).
- **NTF-021** Group mentions are opt-in per group and off by default. A cap on recipients per mention exists and is stated in the UI. `[unverified]` number.
- **NTF-022** Comment, reply and assignment notifications are separate channels, each with email and push toggles.
- **NTF-023** An inbox lists mentions, requests, assignments and invites with read and archived states. Permission requests appear here for approval (PRM-014).
- **NTF-024** Email digests batch by hour or day, never include content a recipient cannot access, and carry a one-click unsubscribe per channel.
- **NTF-025** Notification content respects privacy: lock-screen text can be set to hide card text and page titles.

## Reminders

- **RMD-001** A reminder has a target (page, row, task, card set), a time or recurrence, and a time zone mode: fixed zone or follows the device.
- **RMD-002** Recurrence supports daily, weekly on chosen days, monthly by date or by weekday position, and "every N" for each, with an end date or count. Week start comes from CAL-001.
- **RMD-003** A reminder on a date property fires relative to it (at time, minutes, hours or days before). Changing the date moves the reminder.
- **RMD-004** Reminders for people other than the creator need that person's acceptance of the channel.
- **RMD-005** Missed reminders (device off) show on next open as one grouped item and are not replayed individually.
- **RMD-006** Exact alarm timing on Android needs the exact-alarm permission and falls back to inexact with a note (PRM-060). The notification time shown is the scheduled time, and an inexact delivery says "may arrive late".
- **RMD-007** A reminder list shows upcoming reminders and can be paused or bulk deleted.

## Calendar sync

- **CAL-020** Calendar connections are read-only by default. Write access is a separate explicit grant.
- **CAL-021** Imported calendars show in the planner as a distinct layer with a color, can be hidden, and never copy event details into shared pages.
- **CAL-022** Two-way sync (when built) has one rule for each conflict: edits on both sides, delete on one and edit on the other (same rules as HIS-040..043), and a visible sync log.
- **CAL-023** Recurring event edits distinguish this event, this and following, and all, and the test suite covers each against an external fixture.
- **CAL-024** All-day events keep their date in every time zone (no shift to the previous day for zones behind UTC). Add a test across several zones.
- **CAL-025** Feed refresh interval, last success time and last error are visible. A feed that fails 3 times in a row is flagged and pauses refresh until the user retries.
- **CAL-026** Study blocks written to a calendar carry a deep link back to the planner entry and a stable id so edits update the event, not duplicate it.
- **CAL-027** Calendar scope: which calendars sync is chosen per calendar, not all-or-nothing.
- **CAL-028** Time zones: events store a zone id and a UTC instant. Travel mode shows both home and local time for upcoming events. `[unverified]` demand.
- **CAL-029** Unsupported ICS features (attendee responses, attachments, alarms) are listed in the import report, not dropped silently (ties to IMP-006).
