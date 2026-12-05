# 09.06 Notification routing

Repo facts checked at commit 37105ab against `apps/web/src/server/handlers/push/route.ts` (VAPID public key from `$VAPID_PUBLIC_KEY`, subscribe and delete by endpoint), `apps/web/src/server/handlers/notifications/prefs/route.ts` (daily cap counted on the client's calendar day from its timezone offset, `notificationPrefsSchema`), `apps/web/src/server/handlers/notifications/log/route.ts` (`queryLimit(url, 50, 200)`, `notificationLogEntrySchema`) and `packages/db/src/schema.ts`. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

Today there is a push subscription store, a prefs route with a daily cap counted on the client's day, and a notification log capped at 200 rows per read. There is no routing table, no per-event channel choice, no coalescing and no quiet-hours rule. These entries define routing as a stated decision per event class, so a learner can predict what reaches their phone.

### COL-090 Event classes that may notify

- **Parent / sub-features:** parent COL-000 (collaboration epic), children COL-090.1 to COL-090.3
- **What it does:** Lists the closed set of events that may produce a notification, so no code path invents a new one without a spec change.
- **Rules and edge cases:**
  1. The set is: a mention, a reply to your comment, an assignment of a task to you, a share invite, a room invite, a share channel update, a sync failure that needs a decision, and a backup or restore completion.
  2. Each event carries a stable class id (`mention`, `reply`, `assigned`, `share-invite`, `room-invite`, `channel-update`, `sync-decision`, `backup-result`). An unknown class is dropped and logged, never rendered.
  3. A class is routable only when it names the content it is about: a page id, deck id, channel id or room code. A class without a target is dropped.
  4. Events the learner caused themselves never notify that learner. The actor is compared by handle before routing.
  5. Study reminders, streaks and motivational nudges are not in this set. They are a separate system with its own rules and are out of scope here.
  6. An event that fails routing for any reason still appears in the notification log, so the log is the complete record even when delivery is skipped.
  7. Adding a class requires a spec entry change, a default channel decision, a log schema check and one test asserting the default.
  8. Bulk operations (for example adding 40 cards from a channel) produce at most one notification for the operation, not one per item.
  9. A class that arrives for content the recipient can no longer read is dropped with reason `no-access`, not delivered and not counted against the cap.
  10. Class ids are never localized and never shown to learners; the rendered sentence is built from the class and its target.
- **Data:** `notification_log` gains `class` and `target_kind`, `target_id`. Existing rows read as class `unknown`.
- **API and events:** internal `notification.enqueue` with `{class, actorHandle, recipientHandle, target}`; no public route.
- **UI:** none directly; the log view renders from class and target.
- **Repo placement:** `packages/core/src/online/index.ts` or a new `packages/core/src/notifications/` module marked `new`; handler `apps/web/src/server/handlers/notifications/log/route.ts` extended.
- **Dependencies:** PGS-021 (access check), COL-020 (comments), COL-091 (channel defaults).
- **Acceptance:**
  - [ ] An unknown class is dropped and logged, never rendered.
  - [ ] A self-caused event produces no notification.
  - [ ] A 40 item bulk add produces exactly one notification.
- **Test plan:** unit tests per class with a table of fixtures; one test for the dropped unknown class.
- **Sources:** none external. The set is ours and closed by this entry.
- **Baseline:** [ ] No class set exists. The notification log stores entries without a class or target.
- **Arabic and RTL:** Rendered sentences are localized per class and reuse the content title with `dir="auto"`. The class id never appears in the UI, so it never appears in an RTL layout.

### COL-091 Default channel per class

- **Parent / sub-features:** parent COL-090, children COL-091.1 to COL-091.3
- **What it does:** States, for each class, whether it goes in-app only, to push, or nowhere, so a fresh install has a predictable behavior with no configuration.
- **Rules and edge cases:**
  1. Defaults: mention and reply and assigned go in-app and push; share-invite and room-invite go in-app and push; channel-update goes in-app only; sync-decision goes in-app and push; backup-result goes in-app only.
  2. Push requires a stored subscription for the device and a granted browser permission. Without either, the class degrades to in-app and the log records `channel-degraded`.
  3. When `$VAPID_PUBLIC_KEY` is unset, the client receives `vapidPublicKey: null` and must not offer push at all; the push class then degrades to in-app with no error shown to the learner.
  4. Email is not a channel in this entry. There is no mail sending for notifications.
  5. The default for a class is a constant in code, not a database row, so two devices of the same learner agree on the default.
  6. A learner override per class is stored per account and applied on top of the default, never replacing the degradation rules.
  7. Turning push off for a class keeps the in-app entry; turning in-app off for a class keeps nothing but the log row.
  8. A class may not be turned off for `sync-decision`, because a sync that needs a decision blocks data movement; the setting is shown disabled with the reason.
  9. The default table is printed in the settings screen so a learner can see it without toggling each class.
  10. Changing a default is a spec change with a test per row of the table.
- **Data:** `notification_prefs` per account per class: `in_app`, `push`. Absent means default.
- **API and events:** `GET` and `POST /api/notifications/prefs` (existing route extended with per-class keys); the existing `notificationPrefsSchema` gains a class map.
- **UI:** settings list of classes with two switches each, the default shown as the initial state, and `sync-decision` disabled with a reason line.
- **Repo placement:** `apps/web/src/server/handlers/notifications/prefs/route.ts`, `apps/web/src/server/handlers/push/route.ts` (capability check), prefs UI in `apps/web/src/`.
- **Dependencies:** COL-090, COL-094 (subscription lifecycle), COL-092 (cap).
- **Acceptance:**
  - [ ] Each default in the table has a test asserting in-app and push flags.
  - [ ] With VAPID unset, push is not offered and no error surfaces.
  - [ ] `sync-decision` cannot be switched off and the UI shows the reason.
- **Test plan:** route tests with and without VAPID env; UI test for the disabled switch.
- **Sources:** none external.
- **Baseline:** [~] Push subscribe and delete exist and prefs are stored. [ ] No class table, no defaults, no degradation path, no disabled class.
- **Arabic and RTL:** Class names and reasons are localized. Switch rows keep the switch at the inline-end in both directions, with the label at the inline-start.

### COL-092 Daily cap and quiet hours

- **Parent / sub-features:** parent COL-090, children COL-092.1 to COL-092.4
- **What it does:** Fixes how many push notifications a learner can receive in a day and when none are sent, counted on the learner's own day.
- **Rules and edge cases:**
  1. The daily push cap is 12 per account per calendar day (proposal). The existing prefs route already counts on the client's calendar day from its timezone offset; this entry keeps that basis.
  2. The day boundary is the device's current offset at the time of the send, not an offset stored at signup. A learner who travels gets a day boundary that matches their phone.
  3. When the cap is reached, further pushes are dropped with reason `daily-cap` and the in-app entry is still written.
  4. Quiet hours default to 22:00 to 08:00 in the device's local time, and are a single range per account, not per class.
  5. During quiet hours pushes are held, not dropped. Held pushes are delivered at the end of quiet hours as one coalesced push (COL-097) or dropped if older than 12 hours.
  6. A `sync-decision` event bypasses quiet hours, because a blocked sync needs a decision, and is counted against the cap normally.
  7. Quiet hours do not apply to in-app entries. The in-app list is always current.
  8. A cap of 0 means no push at all and is a valid setting; the UI must not treat 0 as unset.
  9. The cap counter resets at local midnight; a held push delivered after midnight counts against the new day.
  10. The log records the reason for every dropped or held push, so a learner who says "I did not get it" can be answered from the log.
- **Data:** `notification_prefs` gains `push_daily_cap`, `quiet_start_minutes`, `quiet_end_minutes`. Counter rows per account per local date.
- **API and events:** prefs route extended; internal `push.suppressed` with reason `daily-cap` or `quiet-hours`.
- **UI:** cap number input with 0 allowed, quiet hours start and end pickers, and a line stating the current count for today.
- **Repo placement:** `apps/web/src/server/handlers/notifications/prefs/route.ts`, `apps/web/src/server/handlers/push/route.ts`, sender in `apps/server/`.
- **Dependencies:** COL-091, COL-094, COL-097.
- **Acceptance:**
  - [ ] The 13th push of a local day is dropped with `daily-cap` and an in-app entry exists.
  - [ ] A push at 23:30 local is held and delivered after 08:00 or dropped after 12 hours.
  - [ ] A `sync-decision` push during quiet hours is delivered.
  - [ ] Cap 0 blocks all push and is stored as 0, not defaulted.
- **Test plan:** unit tests with a fake clock across a day boundary and a timezone change; route test for cap 0 persistence.
- **Sources:** none external. The 12 and the 22:00 to 08:00 window are proposals marked as such.
- **Baseline:** [~] A daily cap counter on the client's calendar day exists in the prefs route. [ ] No cap value, no quiet hours, no hold and deliver, no bypass rule.
- **Arabic and RTL:** Times render as `22:00` with Western digits in both locales because they are clock readouts; the labels around them are localized. Quiet hours in `ar` read `من 22:00 إلى 08:00` with the range order preserved.

### COL-093 Notification log retention and paging

- **Parent / sub-features:** parent COL-090, children COL-093.1 to COL-093.3
- **What it does:** States how long the log is kept, how it is read, and what a learner can do with an old entry.
- **Rules and edge cases:**
  1. The log keeps 30 days or 1000 rows per account, whichever is reached first (proposal). Pruning runs on write, not on a timer.
  2. Reads use the existing `queryLimit(url, 50, 200)`: default 50, maximum 200 per request, and a request above 200 is clamped rather than refused.
  3. Paging is by cursor on `(created_at, id)`, not offset, so a new entry arriving mid-scroll does not duplicate a row.
  4. Each row stores class, target, channel attempts, final channel, and a reason when suppressed.
  5. A learner can dismiss a row, which sets `dismissed_at` and hides it from the default view; it is not deleted and still counts toward retention.
  6. There is no "mark all read" state on the log itself. Read state belongs to the in-app notification surface, not the audit log.
  7. Clearing the log is a local action that deletes rows on this device and does not affect other devices, matching how local data is owned elsewhere.
  8. Log rows never contain message bodies from room chat or comment text beyond the first 140 characters, which is enough to recognize the item and not enough to be a copy of the content.
  9. A row whose target was deleted shows the class and time with "item deleted" and no link.
  10. Exporting the log is not in this entry.
- **Data:** `notification_log` with `created_at`, `class`, `target_kind`, `target_id`, `channels_attempted`, `final_channel`, `suppress_reason`, `dismissed_at`.
- **API and events:** `GET /api/notifications/log?limit=&cursor=` and `POST /api/notifications/log/dismiss`; existing log route extended.
- **UI:** log view with 50 rows per page, a dismiss action per row, and a "clear on this device" action with a confirmation.
- **Repo placement:** `apps/web/src/server/handlers/notifications/log/route.ts`, `packages/db/src/schema.ts` (`notification_log` new columns), view in `apps/web/src/`.
- **Dependencies:** COL-090, COL-092, area 12 trash rules for cleared rows.
- **Acceptance:**
  - [ ] A limit of 500 returns 200 rows, not an error.
  - [ ] Cursor paging with a new row inserted between pages returns no duplicate.
  - [ ] Pruning at 1001 rows leaves exactly 1000.
- **Test plan:** route tests for limit clamping and cursor stability; unit test for pruning order.
- **Sources:** none external.
- **Baseline:** [x] The log route exists with a 50 default and 200 maximum. [ ] No retention rule, no cursor paging, no class or reason fields, no dismiss.
- **Arabic and RTL:** Times use localized relative strings for the first day and absolute dates after. Row text follows `dir="auto"`; the dismiss action sits at the inline-end.

### COL-094 Push subscription lifecycle

- **Parent / sub-features:** parent COL-090, children COL-094.1 to COL-094.3
- **What it does:** States how a device subscription is created, refreshed, replaced and removed, and what happens when the browser endpoint goes stale.
- **Rules and edge cases:**
  1. A subscription is `{endpoint, keys}` stored per device. Re-subscribing with the same endpoint updates the keys in place rather than creating a second row.
  2. The endpoint is the identity of the subscription. Two devices never share one endpoint, and one device that clears site data produces a new endpoint, leaving the old row to expire.
  3. A send that returns 404 or 410 removes the subscription row immediately and logs reason `endpoint-gone`. No retry is attempted against a gone endpoint.
  4. A send that returns 429 or 5xx is retried with backoff up to 3 attempts, then logged as `push-failed` without removing the subscription.
  5. Removing a subscription uses the existing `DELETE ?endpoint=` path; a missing endpoint in the query is refused with 400 as it is today.
  6. Turning push off in settings deletes the local subscription and calls the delete route; turning it on re-subscribes and posts the new endpoint.
  7. A device that has not synced in 60 days has its subscription pruned (proposal), because a dead phone should not consume cap.
  8. Subscription rows hold no learner content: endpoint, keys, created and last-used times only.
  9. Push capability is reported to the client as the presence of `$VAPID_PUBLIC_KEY`; null means the feature is absent and the UI hides it rather than showing a failing switch.
  10. A failed subscribe (permission denied, no service worker) is a local state, not a server row, and the settings screen says which of the two it is.
- **Data:** `push_subscriptions` (endpoint primary key, keys json, device_id, created_at, last_used_at, last_error).
- **API and events:** existing `GET`, `POST`, `DELETE /api/push`; internal events `push.endpoint-gone`, `push.failed`.
- **UI:** a push switch per device with the reason when unavailable; no error toast for a degraded default.
- **Repo placement:** `apps/web/src/server/handlers/push/route.ts`, sender in `apps/server/`, `packages/db/src/schema.ts`.
- **Dependencies:** COL-091, COL-092.
- **Acceptance:**
  - [ ] Re-subscribe with the same endpoint updates keys and leaves one row.
  - [ ] A 410 response removes the row and logs `endpoint-gone`.
  - [ ] A 500 response retries 3 times and keeps the row.
  - [ ] With VAPID unset the switch is absent, not broken.
- **Test plan:** route tests with a fake push service returning 410 and 500; unit test for endpoint replacement.
- **Sources:** none external. Web Push status meanings are used as behavior, not cited as a spec claim.
- **Baseline:** [~] Subscribe, delete and VAPID key reporting exist. [ ] No endpoint-gone handling, no retry rule, no pruning, no device identity, no last-used tracking.
- **Arabic and RTL:** The switch label and reason lines are localized; no direction-specific layout beyond the standard row.

### COL-095 Which device receives a push

- **Parent / sub-features:** parent COL-090, children COL-095.1 to COL-095.3
- **What it does:** States how a notification picks a device when a learner has several, so one event does not ring three phones.
- **Rules and edge cases:**
  1. Default is: send to the device with the most recent activity, at most one device per event.
  2. If the most recent device is the one that caused the event, send to the next most recent device that has push enabled, because the actor already sees the result.
  3. Devices are ranked by `last_used_at` from sync and push activity, with ties broken by device id so the choice is deterministic.
  4. A learner setting "all devices" is allowed for `sync-decision` only, because a blocked sync is worth waking every device; other classes ignore the setting.
  5. A device that has not been seen for 60 days is excluded from ranking before the choice is made.
  6. When no device is eligible, the event is in-app only and the log records `no-device`.
  7. The choice is made once per event and recorded in the log row, so a re-send after a failure goes to the same device.
  8. A learner with one device gets that device and no ranking cost beyond a single row read.
  9. Device names come from the device registry in HIS-032 where available; a missing name shows as "a device" rather than a raw id.
  10. This entry does not implement cross-device dismissal: dismissing on one device does not clear the in-app entry on another.
- **Data:** `device_registry` (existing in area 12, HIS-032) plus `push_subscriptions.device_id`.
- **API and events:** internal `push.select-device` returning one device id or null.
- **UI:** settings show the chosen device name in the log row detail.
- **Repo placement:** `apps/server/` sender, `packages/db/src/schema.ts` (device id link), shared selector in `packages/core/src/notifications/` marked `new`.
- **Dependencies:** HIS-032 (device registry), COL-094, COL-090.
- **Acceptance:**
  - [ ] Three devices with push produce one send to the most recent.
  - [ ] An actor device is skipped and the next device receives.
  - [ ] A tie ranks deterministically in two runs.
- **Test plan:** unit tests for the selector with fixed device rows; integration test asserting one push call.
- **Sources:** none external.
- **Baseline:** [ ] No device ranking exists. Subscriptions are not linked to a device.
- **Arabic and RTL:** Device names follow `dir="auto"`; the fallback phrase "a device" is localized and avoids a placeholder that could be read as a name.

### COL-096 Mention, reply and assignment precedence

- **Parent / sub-features:** parent COL-090, children COL-096.1 to COL-096.3
- **What it does:** Decides what a learner is told when one action triggers several classes at once, so a single comment does not produce three notifications.
- **Rules and edge cases:**
  1. Precedence is: `assigned` beats `mention` beats `reply` beats `channel-update`.
  2. When a comment both mentions a learner and replies to their comment, one notification is produced with class `mention` and the reply is recorded as a secondary reason in the log.
  3. When an assignment is created in a comment that also mentions the assignee, the class is `assigned` and the mention does not produce a second push.
  4. Precedence applies within a 2 second window (proposal) of the first event for the same learner and target; outside it, a later event is its own notification.
  5. The window is measured on the server's clock, not the client's, so a device with a wrong clock cannot merge two events.
  6. Precedence never merges events across different targets, even in the same window.
  7. A merged notification keeps the highest class and the earliest timestamp for ordering.
  8. The log records the classes that were merged so the record is not lossy.
  9. A learner who muted `reply` still receives `mention` for the same comment.
  10. Precedence is a routing rule, not a rendering rule: the rendered sentence names the highest class only.
- **Data:** log rows gain `merged_classes` text array.
- **API and events:** internal `notification.merge` keyed by `(recipient, target, window)`.
- **UI:** none beyond the single rendered sentence.
- **Repo placement:** `packages/core/src/notifications/` (merge rule marked `new`), log route extended.
- **Dependencies:** COL-090, COL-091, COL-093.
- **Acceptance:**
  - [ ] A mention plus reply on one comment produces one push of class `mention`.
  - [ ] Assignment plus mention produces one push of class `assigned`.
  - [ ] Two events 5 seconds apart on the same target produce two notifications.
  - [ ] Events on different targets in the same window are not merged.
- **Test plan:** unit tests with a fake clock over the window boundary; one integration test through the queue.
- **Sources:** none external.
- **Baseline:** [ ] No precedence or merging exists.
- **Arabic and RTL:** The rendered sentence names the actor and the target with `dir="auto"` around each; the Arabic sentence order is subject then action, not a literal translation of the English word order.

### COL-097 Coalescing and digest

- **Parent / sub-features:** parent COL-090, children COL-097.1 to COL-097.3
- **What it does:** States when several events become one notification, so an active page does not produce a push per comment.
- **Rules and edge cases:**
  1. Same class and same target within 10 minutes (proposal) coalesce into one notification carrying a count.
  2. Coalescing applies to `mention`, `reply` and `channel-update`; `assigned`, `share-invite`, `room-invite`, `sync-decision` and `backup-result` are never coalesced.
  3. A coalesced notification replaces the earlier one in the log rather than adding a row, and the log keeps the count and the first and last timestamps.
  4. Held pushes from quiet hours (COL-092) coalesce across classes into one push with the count of items and no bodies, because a list of titles on a lock screen leaks content.
  5. The digest line reads as a count in the learner's language, for example "5 new comments on Cell structure".
  6. Coalescing stops at the cap: a coalesced notification still counts once against the daily cap, not once per merged event.
  7. A learner who opens the target in the app before the push is sent cancels the pending push, recorded as `opened-before-send`.
  8. Coalescing never crosses accounts and never crosses a device choice.
  9. A coalesced push delivered after 12 hours is dropped, per the quiet hours rule.
  10. There is no scheduled daily digest email or daily summary push in this entry.
- **Data:** `notification_log` gains `coalesce_count`, `first_at`, `last_at`, `cancelled_reason`.
- **API and events:** internal `notification.coalesce`; cancel on `target.opened`.
- **UI:** the in-app entry shows the count and expands to the merged list of the last 10 items.
- **Repo placement:** `packages/core/src/notifications/` (coalescer marked `new`), `apps/server/` sender.
- **Dependencies:** COL-092, COL-096, COL-095.
- **Acceptance:**
  - [ ] Five mentions on one page within 10 minutes produce one push with count 5.
  - [ ] An assignment during the same window is not coalesced into it.
  - [ ] Opening the target before send cancels the push with `opened-before-send`.
  - [ ] A coalesced push counts once against the cap.
- **Test plan:** unit tests with a fake clock; integration test cancelling a queued push.
- **Sources:** none external. The 10 minute window and 12 hour expiry are proposals.
- **Baseline:** [ ] No coalescing, no digest, no cancel-on-open.
- **Arabic and RTL:** Counts and plural forms follow the Arabic plural rules in area 02 (`5 تعليقات`, `2 تعليقان` handled by the plural helper, not by concatenation). Target titles follow `dir="auto"`.

### COL-098 Delivery failures and what the learner sees

- **Parent / sub-features:** parent COL-090, children COL-098.1 to COL-098.3
- **What it does:** States the failure taxonomy for a notification and the one place a learner can see it, so "I never got it" has an answer.
- **Rules and edge cases:**
  1. Failure reasons are a closed set: `no-access`, `self-caused`, `no-device`, `endpoint-gone`, `push-failed`, `daily-cap`, `quiet-hours`, `opened-before-send`, `unknown-class`.
  2. Every reason is written to the log row for the event, including the ones where nothing was sent.
  3. The learner-facing surface is the log detail: it shows the final channel and, when nothing was sent, one plain sentence per reason.
  4. In-app entries are written even when push is suppressed, except for `no-access` and `self-caused`, which produce nothing at all.
  5. A failure never retries the in-app write. The in-app write is local and either succeeds or is retried on next open.
  6. Three consecutive `push-failed` for one device within an hour marks the device `degraded` and stops push to it until a successful send or a manual test.
  7. A manual test push exists in settings and reports the exact failure reason, which is the fastest way to answer a delivery complaint.
  8. Failure reasons are not surfaced as toasts. A failed push is not an error the learner caused and must not interrupt them.
  9. The log row keeps the endpoint's host, never the full endpoint URL, so the record does not become a credential.
  10. Reasons are logged in English codes and rendered in the learner's language from a fixed table.
- **Data:** `notification_log.final_channel`, `suppress_reason`, `endpoint_host`; `push_subscriptions.degraded_at`.
- **API and events:** internal `push.degraded`; settings action `POST /api/push/test`.
- **UI:** log detail sentences per reason; a "send a test notification" button in push settings.
- **Repo placement:** `apps/server/` sender, `apps/web/src/server/handlers/push/route.ts` (test action), log view.
- **Dependencies:** COL-093, COL-094, COL-095.
- **Acceptance:**
  - [ ] Every reason in the closed set has a test that produces a log row with it.
  - [ ] Three failures in an hour mark the device degraded and stop sends.
  - [ ] The test push reports the exact reason.
  - [ ] No toast is shown for a failed push.
- **Test plan:** unit tests per reason; integration test with a failing push service; manual test push against a real browser.
- **Sources:** none external.
- **Baseline:** [ ] No failure taxonomy, no degraded state, no test push.
- **Arabic and RTL:** Reason sentences are short and localized; each names the device or the content with `dir="auto"` where a name appears.

### COL-099 Mute scope and inheritance

- **Parent / sub-features:** parent COL-090, children COL-099.1 to COL-099.3
- **What it does:** States what a mute covers and what it does not, so muting a page does not silently mute the account.
- **Rules and edge cases:**
  1. Mutes exist at three scopes: a target (page, deck, channel), a room, and a person's mentions. Each is separate.
  2. Muting a target suppresses `mention`, `reply` and `channel-update` for that target only; `assigned` and `sync-decision` still notify, because work is waiting.
  3. Muting a room suppresses `room-invite` for that room only. It does not leave the room or hide its presence.
  4. Muting a person's mentions suppresses `mention` and `reply` from that person across targets; it does not hide their comments.
  5. A mute never suppresses in-app entries for `assigned` and `sync-decision`, at any scope.
  6. Mutes are per account and sync like other settings; a mute set on one device applies on all.
  7. A mute has an optional expiry (default none). An expired mute is ignored and pruned on next read.
  8. Muting is not blocking: no access change, no visibility change, no notice to the muted person.
  9. A muted target still shows an unread count in the app; mute affects notification routing only.
  10. The log records `muted` as the suppress reason with the scope, so the record distinguishes a mute from a cap.
- **Data:** `notification_mutes` (id, account, scope_kind, scope_id, expires_at, created_at).
- **API and events:** `GET`, `POST`, `DELETE /api/notifications/mutes`; internal reason `muted`.
- **UI:** mute action on a page header, a room menu, and a person's profile, plus a settings list of current mutes with expiry.
- **Repo placement:** new handler `apps/web/src/server/handlers/notifications/mutes/` (new), `packages/db/src/schema.ts`, UI in `apps/web/src/`.
- **Dependencies:** COL-090, COL-091, COL-098, PGS-021 (no access change).
- **Acceptance:**
  - [ ] A muted target still notifies `assigned`.
  - [ ] A person mute suppresses mentions from that person on all targets.
  - [ ] An expired mute stops suppressing and is pruned.
  - [ ] Mutes sync across two devices in a test.
- **Test plan:** unit tests per scope; integration test syncing a mute between two local databases.
- **Sources:** none external.
- **Baseline:** [ ] No mute model exists at any scope.
- **Arabic and RTL:** Mute lists show target names with `dir="auto"` and scope labels localized; expiry dates use the localized date format from area 02.
