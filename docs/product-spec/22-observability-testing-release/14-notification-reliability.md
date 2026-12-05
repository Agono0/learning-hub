# 22.14 Notification reliability and delivery

**Status:** reachable - `apps/web/src/components/NotificationCenter.tsx` exists and the import graph reaches it; `apps/web/tests/telemetry.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on REL-101..108 and REL-201..208. Grounded in `packages/core/src/notification-center/index.ts`: `NOTIFICATION_CHANNEL_IDS` (12 channels from `review_due` to `league`), `NOTIFICATION_CATEGORIES` (`reviews`, `focus`, `curriculum`, `system`), `DELIVERY_DECISIONS` (`deliver`, `suppress_master`, `suppress_dnd`, `suppress_quiet_hours`, `suppress_channel`, `suppress_cap`) with a plain-language reason for each in `DELIVERY_DECISION_REASON`, `evaluateDelivery`, `deliverViaOs`, `DND_PRESETS` (`1h`, `3h`, `until_tomorrow_morning`), `nextDndUntil`, `dndRemainingMs`, `localDayBoundsIso` and `notificationLogEntrySchema` (title up to 200, body up to 500, action URL up to 500). Quiet hours come from `isQuietHours` in `packages/core/src/reminders/index.ts`, and permission states come from `packages/core/src/permissions/index.ts` (`granted`, `denied`, `undetermined`, `manual`, `unsupported`, with `notifications` and `push` among the ids). Nothing here adds a new notification channel.

### REL-1601 Every notification decision is recorded with its reason

- **Parent / sub-features:** REL-104, area 22. Children REL-1604 (the log).
- **What it does:** Each attempt to notify ends in one of the six repo decisions, and the user can see which decision applied and why.
- **Rules and edge cases:**
  - 1. The decision is one of `DELIVERY_DECISIONS` and is produced by `evaluateDelivery`, not by a caller that decides for itself.
  - 2. The reason shown to the user is the matching string from `DELIVERY_DECISION_REASON`, so the wording is the repo's wording and not a second copy.
  - 3. A suppressed notification is still recorded with its channel and time, so a user asking "why did I not get it" has an answer.
  - 4. A decision record carries the channel, title, body, action URL and time, matching `notificationLogEntrySchema`, with the title bounded at 200 and the body at 500.
  - 5. The record does not carry the learner's identifier beyond the account the log belongs to, and carries no device identifier.
  - 6. A delivery attempt that fails at the OS level is recorded as `deliver` with a failure flag rather than as a suppression, so the two cases stay distinct.
  - 7. The history feed shows the decision and the reason for the last 30 entries and no more (`proposal`), and states that older entries exist.
  - 8. No decision is ever recorded as `deliver` when the OS call did not happen.
- **Data:** the existing notification log entry shape; `delivery_attempts` (`new`) adds a failure flag: entry_id, attempted_at, os_result.
- **API and events:** `GET /api/notifications/history`. Events: `notification.decided` (`new`).
- **UI:** notification history with the reason beside each row.
- **Repo placement:** `DELIVERY_REASONS`, `REASON_WORDS` and `recordDelivery` in `packages/core/src/observability/reasons.ts`, with `apps/web/src/server/handlers/notifications/log/route.ts`.
- **Dependencies:** REL-104, REL-1602.
- **Acceptance:**
  - [ ] Every attempt ends in one of the six decisions.
  - [ ] The reason text comes from `DELIVERY_DECISION_REASON`.
  - [ ] A suppressed attempt is recorded with its channel.
  - [ ] An OS failure is not recorded as a suppression.
- **Test plan:** a matrix test over the six decisions; a test that the reason string is the repo string; a failure-flag test.
- **Sources:** the decision list, the reasons and the log entry schema are read from `packages/core/src/notification-center/index.ts`.
- **Baseline:** `[x]` the decision gate, the reasons and the log schema exist. `[ ]` no history feed and no failure flag.
- **Arabic and RTL:** The history rows mirror and the reason strings are translated in the interface language rather than shown as enum values.

### REL-1602 Quiet hours and do not disturb, and the difference between them

- **Parent / sub-features:** REL-1601, REL-1606.
- **What it does:** Quiet hours protect sleep on a schedule and do not disturb is a temporary switch, and each suppression says which one applied.
- **Rules and edge cases:**
  - 1. Quiet hours use `isQuietHours` from `packages/core/src/reminders/index.ts` with the user's start and end times in 24-hour form, and a window that crosses midnight is handled.
  - 2. Do not disturb uses the repo presets `1h`, `3h` and `until_tomorrow_morning` through `nextDndUntil`, and the remaining time comes from `dndRemainingMs`.
  - 3. The two produce different reasons (`suppress_quiet_hours` and `suppress_dnd`), and the history shows which one applied.
  - 4. A notification suppressed by quiet hours is not delivered later in a burst; the next reminder is computed normally by `planReminders`.
  - 5. Turning do not disturb on does not change the user's channel preferences, and turning it off restores them unchanged.
  - 6. Quiet hours apply in the user's local time and follow a timezone change without a manual reset.
  - 7. A user can turn quiet hours off entirely, and the setting screen says that reminders may then arrive at night.
  - 8. An in-app banner is not suppressed by do not disturb or quiet hours, because it does not leave the app, and the settings screen says so.
- **Data:** the existing `notificationPrefs` fields for quiet hours and do not disturb; no new table.
- **API and events:** `PATCH /api/notifications/prefs`. Events: `notification.dnd.set` (`new`).
- **UI:** settings with quiet hours times and the three do-not-disturb presets.
- **Repo placement:** `isQuietHours` in `packages/core/src/notification-center/index.ts` and `packages/core/src/notification-center/gate.ts`, with the reason code `suppress_quiet_hours` in `packages/core/src/observability/reasons.ts`.
- **Dependencies:** REL-1601, REL-1606.
- **Acceptance:**
  - [ ] A midnight-crossing quiet window is handled.
  - [ ] The two suppressions carry different reasons.
  - [ ] A suppressed reminder is not delivered in a later burst.
  - [ ] In-app banners are unaffected by both.
- **Test plan:** a midnight-crossing window test; a preset expiry test with a fake clock; a test that preferences are unchanged after do not disturb ends.
- **Sources:** `isQuietHours` is read from `packages/core/src/reminders/index.ts`; the presets and the two helpers are read from `packages/core/src/notification-center/index.ts`.
- **Baseline:** `[x]` quiet hours, do not disturb and their helpers exist. `[ ]` no stated no-burst rule and no banner exemption line.
- **Arabic and RTL:** Times use the user's 12 or 24 hour choice and numerals; the settings rows mirror and the preset names are translated.

### REL-1603 A missed reminder is not delivered late in a burst

- **Parent / sub-features:** REL-1602, REL-1601.
- **What it does:** When the app was closed or the device was off, the reminders that were missed do not all arrive when it comes back.
- **Rules and edge cases:**
  - 1. At most one catch-up notification is delivered per category per local day, chosen as the most recent missed item, and the rest are dropped with a recorded reason.
  - 2. The daily cap behind `suppress_cap` counts OS deliveries already made today from `DeliveryContext.deliveredToday`, and a catch-up counts against it.
  - 3. A reminder whose time has passed by more than a stated window (`proposal`: 2 hours) is dropped rather than delivered.
  - 4. Dropped items appear in the notification history with their decision, so the user can see what was skipped.
  - 5. The in-app notification centre still lists the underlying items, because it is not subject to the OS cap.
  - 6. A burst across several categories is ordered by category, not by time, so a review reminder never arrives after a focus-complete message it preceded.
  - 7. A catch-up notification's body states that it is a summary of what was missed, rather than pretending to be the original reminder.
  - 8. The catch-up rule is computed per local day using `localDayBoundsIso`, so a device crossing a timezone does not get two catch-ups for one day.
- **Data:** the existing log entries; no new table.
- **API and events:** delivery path only. Events: `notification.catchup.sent`, `notification.dropped` (`new`).
- **UI:** history rows marked as catch-up or dropped.
- **Repo placement:** Not built. No catch-up, coalesce, burst or missed-reminder logic in `packages/core/src/notification-center/gate.ts` or `index.ts`; the only digest reference is catalog copy in `index.ts`. The catch-up rule belongs in `planCatchUp` in `packages/core/src/notifications/catchup.ts` (new).
- **Dependencies:** REL-1601, REL-1602.
- **Acceptance:**
  - [ ] At most one catch-up per category per local day.
  - [ ] A reminder older than the window is dropped and recorded.
  - [ ] The catch-up counts against the daily cap.
  - [ ] The body says it is a summary.
- **Test plan:** a fake clock test with 12 missed reminders; a timezone change test; a cap interaction test.
- **Sources:** `DeliveryContext.deliveredToday`, `suppress_cap` and `localDayBoundsIso` are read from `packages/core/src/notification-center/index.ts`.
- **Baseline:** `[x]` the daily cap exists. `[ ]` no catch-up rule and no drop record.
- **Arabic and RTL:** The catch-up body is written as a full sentence in both languages; the history marker sits before the title in the reading order.

### REL-1604 The notification log, and what it does and does not prove

- **Parent / sub-features:** REL-1601, REL-1603.
- **What it does:** The log records what the app decided and attempted, and the screen says plainly that a delivered attempt is not proof the person saw it.
- **Rules and edge cases:**
  - 1. The log records decisions and attempts made by this app on this account, with the time of the decision.
  - 2. It does not record an open, a read, a tap or a dismissal, and no such field exists.
  - 3. The screen states in one line that a delivered notification may still have been missed.
  - 4. The log is per account and readable only by that account, and support reads it only through the consent path in REL-1502.
  - 5. Entries are kept for a stated window (`proposal`: 30 days) and older entries are deleted by a job rather than by a client.
  - 6. A log entry is never edited; a corrected decision is a new entry.
  - 7. The log carries no device identifier, no push token and no IP address.
  - 8. Export of the log is included in the user's data export, with the same fields the screen shows.
- **Data:** the existing notification log; a retention job in `apps/worker/src/` (`new` work).
- **API and events:** `GET /api/notifications/history`. No event on view (`proposal`).
- **UI:** history screen with the one-line caveat.
- **Repo placement:** `GET` and `POST` in `apps/web/src/server/handlers/notifications/log/route.ts`, with the history surface in `apps/web/src/components/NotificationCenter.tsx`.
- **Dependencies:** REL-1601, REL-604.
- **Acceptance:**
  - [ ] No open, read, tap or dismissal field exists.
  - [ ] The caveat line is present on the screen.
  - [ ] Entries older than the window are deleted by the job.
  - [ ] The log carries no device id, token or address.
- **Test plan:** a schema test asserting the absent fields; a retention test; an export test.
- **Sources:** the entry shape is `notificationLogEntrySchema` in `packages/core/src/notification-center/index.ts`; retention follows REL-604 and REL-605.
- **Baseline:** `[x]` the log entry shape exists. `[ ]` no history screen, caveat or retention job.
- **Arabic and RTL:** The caveat is written in plain language in both languages and is not shortened to a label; the history rows mirror.

### REL-1605 Push registration, token change and failure handling

- **Parent / sub-features:** REL-1601, REL-1607.
- **What it does:** Push registration is tied to a device and an account, a token that changes is replaced rather than duplicated, and a failing device is reported to the person.
- **Rules and edge cases:**
  - 1. A push token is stored against the account and the device, and one device has at most one active token.
  - 2. A new token for the same device replaces the old one, and the old token is marked retired rather than deleted, so a late error can still be attributed.
  - 3. A token that the push service reports as unregistered is retired and the person sees a line asking them to re-enable notifications on that device.
  - 4. Signing out removes the token for that device only, and signing in on another device does not remove the first device's token.
  - 5. A push send failure is retried at most twice with backoff and then recorded, and a failure is never retried more than the retry limit.
  - 6. The token is never written to the notification log, to telemetry or to a support ticket.
  - 7. A device that has not been seen for a stated period (`proposal`: 60 days) has its token retired, and the person is not notified about that.
  - 8. Deleting the account deletes every token for it in the same action.
- **Data:** `push_tokens` (`new`): id, account_id, device_id, token_hash, state (`'active'`, `'retired'`), created_at, last_seen_at, retired_reason.
- **API and events:** `POST /api/push/register`, `POST /api/push/unregister`. Events: `push.token.registered`, `push.token.retired` (`new`).
- **UI:** device list in notification settings with a re-enable hint.
- **Repo placement:** `packages/core/src/notifications/push.ts` (`new`).
- **Dependencies:** REL-1607, REL-1601.
- **Acceptance:**
  - [ ] One active token per device.
  - [ ] A replaced token is retired, not deleted.
  - [ ] An unregistered token produces a re-enable line.
  - [ ] Account deletion removes every token.
- **Test plan:** a replace test; an unregistered-token test; a retry-limit test with a fake sender.
- **Sources:** our design; the repo has no push table, and the permission ids `push` and `notifications` are read from `packages/core/src/permissions/index.ts`.
- **Baseline:** `[ ]` no push token store.
- **Arabic and RTL:** The device list mirrors and the re-enable hint is a full sentence in both languages.

### REL-1606 Channel and category preferences, and what turning one off does

- **Parent / sub-features:** REL-1601, REL-1602.
- **What it does:** The user can turn off a channel or a whole category, and the effect on each of the 12 channels is stated rather than left to be discovered.
- **Rules and edge cases:**
  - 1. Preferences are per channel across the 12 ids in `NOTIFICATION_CHANNEL_IDS`, and the four categories in `NOTIFICATION_CATEGORIES` group them for display.
  - 2. Turning a channel off produces `suppress_channel` for that channel only, and other channels keep working.
  - 3. The master switch produces `suppress_master`, and the screen states that it stops every OS notification while in-app banners continue.
  - 4. The settings screen lists each channel with a one-line description of what it would send and when, taken from the repo catalog rather than written again.
  - 5. Turning everything off does not delete preferences; turning a channel back on restores the previous settings for it.
  - 6. A channel that needs a device permission which is denied shows the denied state beside it, with the OS settings path, and does not silently appear enabled.
  - 7. A preference change takes effect on the next decision and does not retroactively change the history.
  - 8. The mapping from reminder kinds to channels stays the one in `REMINDER_KIND_TO_CHANNEL`, so a new reminder kind cannot bypass a channel switch.
- **Data:** the existing `notificationPrefs` shape (`notificationPrefsSchema`); no new table.
- **API and events:** `PATCH /api/notifications/prefs`. Events: `notification.prefs.changed` (`new`).
- **UI:** settings grouped by the four categories.
- **Repo placement:** `GET` and `PUT` in `apps/web/src/server/handlers/notifications/prefs/route.ts`, which re-validates and drops unknown channel ids against `NOTIFICATION_CHANNELS`.
- **Dependencies:** REL-1601, REL-1607.
- **Acceptance:**
  - [ ] All 12 channels appear with a description from the catalog.
  - [ ] A channel switch produces `suppress_channel` for that channel only.
  - [ ] A denied permission is shown as denied beside the channel.
  - [ ] A new reminder kind cannot bypass a channel switch.
- **Test plan:** a test that every channel id appears; a per-channel suppression test; a test that `REMINDER_KIND_TO_CHANNEL` covers every reminder kind.
- **Sources:** the channel ids, categories, catalog and `REMINDER_KIND_TO_CHANNEL` are read from `packages/core/src/notification-center/index.ts`; reminder kinds are from `packages/core/src/reminders/index.ts`.
- **Baseline:** `[x]` the channel catalog, categories and prefs schema exist. `[ ]` no settings screen and no completeness check.
- **Arabic and RTL:** The category groups mirror and the channel descriptions are translated; the switch control sits on the reading side of each row.

### REL-1607 When the device refuses notifications, the app says so and keeps working

- **Parent / sub-features:** REL-1606, REL-1605.
- **What it does:** A denied or unqueryable permission is shown honestly, and everything that does not need it keeps working.
- **Rules and edge cases:**
  - 1. The permission state is one of `granted`, `denied`, `undetermined`, `manual` or `unsupported` from `packages/core/src/permissions/index.ts`, and `manual` is never reported as granted.
  - 2. A `denied` state shows the OS settings path for the current platform and does not re-prompt automatically.
  - 3. An `unsupported` state, such as push inside a desktop webview, hides the push controls and says the platform does not support them.
  - 4. With notifications denied, in-app banners, the notification centre and the planner keep working, and the screen says which of those still work.
  - 5. `exact_alarms` and `battery_optimization` are handled the same way, with `manual` states telling the person to check the OS settings themselves.
  - 6. A permission granted later is picked up on the next app open without a restart of the notification logic.
  - 7. The app never shows a permission prompt on first launch before the person has used the feature that needs it.
  - 8. The permission state is shown beside the affected channel in settings, not only on a separate permissions page.
- **Data:** no new table; the state comes from the permissions module.
- **API and events:** `GET /api/permissions/state` reads the device state. No event on a permission change (`proposal`).
- **UI:** settings rows with the state and the OS path.
- **Repo placement:** `packages/core/src/notifications/permissions.ts` (`new`) wrapping `packages/core/src/permissions/index.ts`.
- **Dependencies:** REL-1606, REL-1605.
- **Acceptance:**
  - [ ] `manual` is never displayed as granted.
  - [ ] A denied state shows the OS path and does not re-prompt.
  - [ ] In-app surfaces keep working with notifications denied.
  - [ ] A later grant is picked up without a restart.
- **Test plan:** a state matrix test across the five statuses; a test that no prompt fires on first launch; a later-grant test.
- **Sources:** the five statuses, the `manual` rule and the platform list are read from `packages/core/src/permissions/index.ts`.
- **Baseline:** `[x]` the permissions module with the five statuses exists. `[ ]` no settings display and no first-launch rule.
- **Arabic and RTL:** State labels are translated words, not raw values; the OS path is shown as a short numbered sentence in the interface language.

### REL-1608 Measuring delivery without tracking people

- **Parent / sub-features:** REL-1604, REL-102.
- **What it does:** The team can tell whether notifications are being suppressed by mistake, using counts only, and nothing measures a person.
- **Rules and edge cases:**
  - 1. The measurement is a daily count per channel and per decision, produced from the log by a job, with no per-account dimension.
  - 2. Counts are aggregated before they leave the device or the server, and a bucket with fewer than a stated number of accounts (`proposal`: 20) is dropped rather than reported.
  - 3. A suppression rate is reported as a ratio with its numerator and denominator stated, never as a bare percentage.
  - 4. Nothing measures opens, taps, reads or dismissals, because none of them is recorded, and the report says so.
  - 5. The report is opt-in with the rest of telemetry under REL-102, and turning telemetry off removes the account from the counts.
  - 6. The report is internal only and is not shown to a learner as a score or a comparison.
  - 7. A sudden change in the suppression rate for one decision is surfaced as a signal with its date, and the signal does not name an account.
  - 8. The report has a stated retention (`proposal`: 13 months) and is deleted on that window.
- **Data:** `notification_daily_counts` (`new`): day, channel, decision, count. No account column.
- **API and events:** an internal read only; no public endpoint. Events: `notification.counts.built` (`new`).
- **UI:** none in the learner app; the internal report is a table.
- **Repo placement:** `packages/core/src/notifications/metrics.ts` (`new`), job in `apps/worker/src/` (`new` work).
- **Dependencies:** REL-1604, REL-102.
- **Acceptance:**
  - [ ] Counts carry no account dimension.
  - [ ] Small buckets are dropped rather than reported.
  - [ ] A ratio always shows its numerator and denominator.
  - [ ] Turning telemetry off removes the account from the counts.
- **Test plan:** a test that the table has no account column; a small-bucket test; a ratio-format test.
- **Sources:** our design; the telemetry consent rule is REL-102 and the dedupe behaviour is read from `apps/web/src/lib/telemetry.ts`.
- **Baseline:** `[ ]` no delivery counts. `[x]` the log the counts would be built from exists.
- **Arabic and RTL:** Not applicable to the learner app, because the report has no learner surface; the internal table uses Western numerals.
