# 36.6 Notification preferences boundary

**Status:** reachable - `apps/web/src/components/NotificationBell.tsx` exists and the import graph reaches it; `packages/core/tests/notifications.test.ts` imports it; not driven in a browser.

Header: derived from `packages/core/src/notification-center/index.ts`, `packages/core/src/notifications.ts` and `apps/web/src/components/NotificationBell.tsx` on branch docs/product-spec-1. Compared owned files: `13-settings-i18n/02-notifications-reminders-calendar-sync.md`, `13-settings-i18n/03-notifications-detailed.md`, `13-settings-i18n/06-notification-channels-detailed.md`. Folder 13 owns the settings and the delivery gate; this folder only records how the derived attention list meets them.

### NTI-151 The bell list bypasses the delivery gate

- **Parent / sub-features:** NTI-101. Children: none.
- **What it does:** AS-BUILT: the needs-attention list is shown in the panel regardless of notification preferences, and the one daily OS reminder is sent by the bell without calling `evaluateDelivery`. This diverges from the statement in folder 13 entry NTF-001 that every notification from any channel passes one decision function. The divergence stays open for reconciliation.
- **Rules and edge cases:**
  1. The in-app list is not a delivery. Quiet hours, the daily cap and do-not-disturb apply to OS notifications, so showing a list on open is consistent with that policy.
  2. The daily reminder uses its own on/off flag in `localStorage`, not `masterEnabled` or the `review_due` channel flag in `notificationPrefsSchema`. Turning the master switch off in the settings does not stop it.
  3. The reminder does not check quiet hours, so it can fire at night if the page is open then.
  4. It does not write a `notification_log` row, so a daily-cap count in the log never includes it.
  5. Proposal: route the reminder through `evaluateDelivery('review_due' or 'exam_countdown', prefs, ctx)` and log the decision, then drop the separate flag.
  6. Moving to the gate changes where the opt-in lives, so existing localStorage opt-ins need a one-time carry-over.
- **Data:** `user_settings.notification_prefs` (read by folder 13), localStorage keys `lh-reminders-enabled` and `lh-reminders-last-fire` (bell only).
- **API and events:** none new in this entry.
- **UI:** the bell header switch and the settings notification page must show one state.
- **Repo placement:** `apps/web/src/components/NotificationBell.tsx`, `packages/core/src/notification-center/index.ts` (`evaluateDelivery`, `deliverViaOs`).
- **Dependencies:** folder 13 NTF-001, NTF-003, NTF-004; NTI-112.
- **Acceptance:**
  - [ ] With the master switch off, the bell sends no OS reminder.
  - [ ] During quiet hours the bell sends no OS reminder and a history row says why.
  - [ ] The bell switch and the settings page agree after a reload.
- **Test plan:** component test with mocked prefs and clock; manual: master off, open the app, confirm silence.
- **Sources:** `apps/web/src/components/NotificationBell.tsx` and `packages/core/src/notification-center/index.ts` (read), folder 13 files listed above (read).
- **Baseline:** [x] built: the bell's reminder runs through `planDailyReminder` in `daily-reminder.ts`, which calls `evaluateDelivery` and returns the reason it stopped. The bell imports the wrapper, not the gate, so a grep for the gate name in the bell still finds nothing.
- **Arabic and RTL:** no direction-specific behavior.

### NTI-152 Mapping derived items to notification channels

- **Parent / sub-features:** NTI-151. Children: none.
- **What it does:** the settings catalog names channels, the bell derives items. There is no mapping between them, so a learner who turns a channel off sees the matching item in the bell anyway. This entry fixes which item belongs to which channel, only for the in-app list's optional filtering.
- **Rules and edge cases:**
  1. Proposed mapping: item `due` to channel `review_due`, `streak` to `streak_saver`, `exam:*` to `exam_countdown`, `lesson:*` to `curriculum_nudge`. The catalog `REMINDER_KIND_TO_CHANNEL` maps planner kinds, not bell ids, so this table is new.
  2. A channel switched off should hide the OS delivery, not necessarily the in-app item. Whether the panel also hides it is an open decision for the owner of folder 13.
  3. Channel ids come from the closed list `NOTIFICATION_CHANNEL_IDS`; unknown stored ids are dropped by the parser, so a missing channel entry falls back to the catalog default.
  4. Items with no channel, if any appear later, default to shown.
  5. The mapping lives next to the derivation, so adding an item kind forces adding a channel decision.
- **Data:** no new storage; reads `notificationPrefsSchema` channel flags.
- **API and events:** none.
- **UI:** none until the open decision is made.
- **Repo placement:** `packages/core/src/notifications.ts` (new constant), tests `notifications.test.ts`.
- **Dependencies:** NTI-151, folder 13 NTF-040, NTF-041, NTF-043, NTF-046.
- **Acceptance:**
  - [ ] Every id pattern the builder emits has a channel in the table.
  - [ ] A unit test fails when a new id kind lacks a mapping.
- **Test plan:** table test over all emitted ids.
- **Sources:** `packages/core/src/notification-center/index.ts` (`NOTIFICATION_CHANNEL_IDS`, `REMINDER_KIND_TO_CHANNEL`, read), `packages/core/src/notifications.ts` (read).
- **Baseline:** [x] built: `notificationChannelFor(id)` in `packages/core/src/notifications.ts` maps `due`, `streak`, `exam:*` and `lesson:*` to their channels and returns null for an unknown kind.
- **Arabic and RTL:** no direction-specific behavior.
