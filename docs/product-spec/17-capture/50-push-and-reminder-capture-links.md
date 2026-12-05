# 17.50 Notifications that lead to capture

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover reminders and notifications that open a capture quickly. Core capture is 17.1 to 17.16.

### PSH-001 Capture reminder notification

- **Parent / sub-features:** PSH-000 capture notifications. Children PSH-002 to PSH-008.
- **What it does:** A reminder opens the composer with a chosen template.
- **Rules and edge cases:**
  1. Time or place not used, time only.
  2. Template pick.
  3. Quiet hours.
  4. Zone aware.
  5. Cancel.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/notify/reminder.ts` (new), tests `packages/core/tests/reminder.test.ts` (new)
- **Dependencies:** RPI-001
- **Acceptance:**
  - [ ] Opens composer.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PSH-002 Quick reply capture

- **Parent / sub-features:** PSH-001.
- **What it does:** A notification action lets the user type a quick note.
- **Rules and edge cases:**
  1. Reply field.
  2. Stored as capture.
  3. Offline queue.
  4. Source notification.
  5. Limits.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/notify/reply.ts` (new), tests `packages/core/tests/reply.test.ts` (new)
- **Dependencies:** PSH-001
- **Acceptance:**
  - [ ] Reply stored.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PSH-003 Notification permission flow

- **Parent / sub-features:** PSH-001.
- **What it does:** The app asks for permission at a useful moment with a reason.
- **Rules and edge cases:**
  1. Not at first launch.
  2. Reason text.
  3. Decline path.
  4. Settings link.
  5. Test on both OS.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/notify/permission.ts` (new), tests `packages/core/tests/permission.test.ts` (new)
- **Dependencies:** PSH-001
- **Acceptance:**
  - [ ] Not at first launch.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PSH-004 Notification grouping and limits

- **Parent / sub-features:** PSH-001.
- **What it does:** Capture notifications go through the existing delivery gate, which already applies master switch, do not disturb, channel choice, quiet hours and a daily cap in a fixed order and gives a reason for every suppression.
- **Rules and edge cases:**
  1. Order is fixed in `evaluateDelivery(channelId, prefs, ctx)` (verified): master off, then do not disturb, then channel off, then quiet hours, then daily cap, then deliver.
  2. The daily cap is `dailyCap`, an integer from 1 to 30 with default 8, across all channels. This replaces the earlier proposal of 5 in this entry.
  3. Quiet hours default to 22:00 to 08:00 and are enabled by default; an overnight window is handled (`isQuietHours` with start later than end); equal start and end means never quiet.
  4. Do not disturb presets are 1h, 3h and until tomorrow morning; the last lands on the next occurrence of the quiet hours end, so never the same morning (`nextDndUntil`).
  5. A suppressed notification is not shown but is recorded with its reason text, for example 'Quiet hours (sleep protected)' or 'Daily notification cap reached', in the history feed.
  6. Capture reminders use a channel in `NOTIFICATION_CHANNELS`; a new channel id is added to the catalog, and old stored prefs without it fall back to the catalog default (`parseNotificationPrefs`).
  7. Capture follow ups group into one summary notification when more than 3 are due in the same 10 minutes (proposal).
- **Data:** Existing `notificationPrefs {masterEnabled, channels, quietHours{enabled,start,end}, dailyCap, doNotDisturbUntil}` (verified schema). New channel entry `capture` and a history row `{channel, decision, at}`.
- **API and events:** Client: `evaluateDelivery`, `deliverViaOs`, `nextDndUntil`, `dndRemainingMs` (verified). Event `notification.suppressed {decision}`.
- **UI:** Notification center with the history feed showing the reason, a DND quick action with the three presets and a countdown, and a daily cap slider from 1 to 30.
- **Repo placement:** `evaluateDelivery`, `dailyCap` and `isQuietHours` in `packages/core/src/notification-center/gate.ts`, with `NOTIFICATION_CHANNELS` and `deliverViaOs` in `packages/core/src/notification-center/index.ts`. Nothing at `packages/core/src/notify/group.ts`. Not built: the capture channel and summary grouping.
- **Dependencies:** PSH-001
- **Acceptance:**
  - [ ] With master off every channel returns `suppress_master`.
  - [ ] At 23:30 with default prefs a capture reminder returns `suppress_quiet_hours`.
  - [ ] With `dailyCap` 8 and 8 delivered today the ninth returns `suppress_cap`.
  - [ ] `nextDndUntil('until_tomorrow_morning', 2026-11-29T23:00)` returns 2026-11-30 at 08:00 local.
  - [ ] A channel unknown to stored prefs gets the catalog default on load.
  - [ ] The history feed shows the reason text for each suppression.
- **Test plan:** Existing tests in `packages/core/tests/notification-center.test.ts` (verified file). Named cases to add or confirm: `order_master_before_dnd`, `dnd_active_until_boundary_exclusive`, `quiet_overnight_23_30_suppressed_07_59_suppressed_08_00_delivered`, `cap_8_delivered_blocks_9th`, `equal_quiet_start_end_never_quiet`, `dnd_tomorrow_morning_after_midnight_is_next_day`, `unknown_channel_dropped_missing_channel_defaulted`.
- **Sources:** our design
- **Baseline:** `[x]` the gate, prefs schema, DND presets and reason texts exist (`packages/core/src/notification-center/index.ts`, `packages/core/src/reminders/index.ts`, verified). The `capture` channel, summary grouping and the feed UI for capture are `[ ]`.
- **Arabic and RTL:** no direction-specific behavior.

### PSH-005 Local notifications only

- **Parent / sub-features:** PSH-001.
- **What it does:** Notifications are local with no server push required for capture.
- **Rules and edge cases:**
  1. Scheduled locally.
  2. No tracking ids.
  3. Works offline.
  4. Restore after reboot.
  5. Cap of scheduled items on iOS noted.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/notify/local.ts` (new), tests `packages/core/tests/local.test.ts` (new)
- **Dependencies:** PSH-001
- **Acceptance:**
  - [ ] Reboot restore works.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PSH-006 Notification content privacy

- **Parent / sub-features:** PSH-001.
- **What it does:** Lock screen text can be hidden or generic.
- **Rules and edge cases:**
  1. Setting.
  2. Generic default for private items.
  3. Preview off option.
  4. Screen reader text.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/notify/privacy.ts` (new), tests `packages/core/tests/privacy.test.ts` (new)
- **Dependencies:** PSH-001
- **Acceptance:**
  - [ ] Generic text option works.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PSH-007 Notification history in app

- **Parent / sub-features:** PSH-001.
- **What it does:** A list shows past capture notifications and their results.
- **Rules and edge cases:**
  1. 30 days.
  2. Clear.
  3. Open item.
  4. Count.
  5. Filter.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/notify/history.ts` (new), tests `packages/core/tests/history.test.ts` (new)
- **Dependencies:** PSH-001
- **Acceptance:**
  - [ ] List shows results.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PSH-008 Notification tests

- **Parent / sub-features:** PSH-001.
- **What it does:** Tests pin the delivery gate order, quiet hour edges and DND math for capture notifications, with fixed clocks.
- **Rules and edge cases:**
  1. Every case passes `now` explicitly; no test reads the real clock.
  2. Quiet hours boundary: 22:00 is quiet, 21:59 is not, 07:59 is quiet, 08:00 is not (the end is exclusive).
  3. The cap boundary: `deliveredToday` 7 delivers with cap 8; 8 suppresses.
  4. DND: `now` equal to `doNotDisturbUntil` is not suppressed (strictly `now < until`).
  5. Preset math: 1h adds exactly 3,600,000 ms; 3h adds 10,800,000 ms.
  6. Timezone: tests run in two process timezones (Africa/Cairo and America/Los_Angeles) because `extractHHMM` uses local time.
  7. A malformed `doNotDisturbUntil` is rejected by the schema.
- **Data:** none, tests.
- **API and events:** `evaluateDelivery`, `nextDndUntil`, `dndRemainingMs`, `isQuietHours`.
- **UI:** none, tests.
- **Repo placement:** `packages/core/src/notify/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** PSH-001
- **Acceptance:**
  - [ ] All boundary cases listed above pass in both timezones.
  - [ ] Changing the decision order makes at least one test fail.
  - [ ] No test depends on the wall clock.
- **Test plan:** Cases: `quiet_2200_true_2159_false`, `quiet_0759_true_0800_false`, `cap_7_deliver_8_suppress`, `dnd_now_equals_until_delivers`, `dnd_1h_plus_3600000`, `dnd_3h_plus_10800000`, `tz_cairo_vs_la_same_decision_for_same_local_time`, `bad_dnd_iso_rejected`. File: `packages/core/tests/notification-center.test.ts`.
- **Sources:** our design
- **Baseline:** `[~]` the test file exists (verified); the boundary and timezone cases are `[ ]` unless already present.
- **Arabic and RTL:** no direction-specific behavior.
