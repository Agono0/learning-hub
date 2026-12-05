# 17.65 Service worker caching and push

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover what the service worker caches, offline capture writes, push subscription and notification clicks, grounded in `apps/web/public/sw.js`, `apps/web/src/platform/pwa.ts` and `apps/web/src/platform/permissions.ts` (all read). Core capture is 17.1 to 17.16.

### SWK-001 Cache strategy table and limits

- **Parent / sub-features:** SWK-000 service worker. Children SWK-002 to SWK-004.
- **What it does:** One table states what the service worker caches, how, and what it must never cache, matching the code that exists and adding size limits that do not exist yet.
- **Rules and edge cases:**
  1. Verified strategies: static build assets under `/_next/static/` and `/icon*` are cache first in `lh-sw-v1-static` (a miss that fails returns 504 with an empty body); navigations are network first with the page cache and then `/offline.html` as the floor; same origin `/api/` GET is network first with the `lh-sw-v1-api` cache as fallback.
  2. Cross origin requests are ignored (`url.origin !== self.location.origin`), and non GET requests are ignored, so no capture write is ever cached.
  3. Gap: the code sets no limit on the number of entries in the page cache or the api cache, so they can grow without bound. New: cap the page cache at 50 entries and the api cache at 100 entries (proposal), removing the oldest first.
  4. Gap: API responses are cached under the request URL including query strings, so a search with a typed query adds an entry per keystroke result; new: do not cache API GETs whose URL has a `q` or `search` parameter (parameter names are a proposal).
  5. Private data: API responses can contain user notes. Cached copies live only in the browser profile of the same user; on sign out or on clearing data the three caches are deleted.
  6. The cache version constant changes on each release and old caches are removed on activate (verified).
  7. The table is part of the offline help page, so users know what works offline.
- **Data:** No table. Cache names `lh-sw-v1-static`, `lh-sw-v1-pages`, `lh-sw-v1-api`.
- **API and events:** None new. Event `sw.cache_trimmed {cache, removed}` from the worker to the page for debug builds.
- **UI:** An Offline help page with the table and a Clear offline data button (deletes the three caches).
- **Repo placement:** `packages/core/src/platform/sw-caches.ts` (new), tests `packages/core/tests/sw-caches.test.ts` (new)
- **Dependencies:** PWS-003
- **Acceptance:**
  - [ ] Static assets are served from cache when offline.
  - [ ] The 51st page visited removes the oldest page cache entry.
  - [ ] A search API GET with `q=` is not cached.
  - [ ] Clear offline data empties all three caches and the next offline visit shows the offline page.
  - [ ] On sign out the three caches are deleted.
- **Test plan:** Browser tests against the real `sw.js` in a service worker test harness: `static_cache_first_hit`, `static_miss_offline_504`, `navigation_falls_to_offline_html`, `api_fallback_503_offline_json`, `non_get_ignored`, `cross_origin_ignored`, `page_cache_cap_50_evicts_oldest`, `search_url_not_cached`, `clear_offline_data_empties_caches`.
- **Sources:** `apps/web/public/sw.js` (read in full).
- **Baseline:** `[~]` the three strategies and the origin and method filters exist (`apps/web/public/sw.js`, verified). Entry caps, the no cache rule for search URLs and clear on sign out are `[ ]`.
- **Arabic and RTL:** The help page table is available in Arabic.

### SWK-002 Offline capture writes

- **Parent / sub-features:** SWK-001.
- **What it does:** Because the worker never caches or replays non GET requests, offline capture needs its own queue in the page, and this entry says exactly where it sits.
- **Rules and edge cases:**
  1. Verified: non GET API calls are not cached and not replayed by `sw.js`; its header comment says failures surface to the UI as usual.
  2. So a capture made offline from the web app must be written to a local store first (IndexedDB) with a `client_id`, then sent when online; the same `client_id` idempotency as OFL-004 applies.
  3. Background sync from the service worker is not used in v1 because browser support is uneven (not verified in this repo); the queue drains when the app is open and online, on focus, and on a 30 second timer, matching the extension alarm cadence.
  4. A capture is shown in the inbox immediately with the state 'waiting to send'.
  5. Queue limits: 200 items and 50 MB of local media (proposal); above that new captures are refused with a clear message, never dropped.
  6. On sign out the queue is kept per account id and is not sent under another account.
  7. The queue is visible in Offline settings with Retry all and Delete.
- **Data:** IndexedDB store `capture_outbox(client_id, path, body, media_ref, queued_at, tries, state)` (client only).
- **API and events:** Same `POST /api/capture`; the page sets header `x-client-id`. Event `capture.outbox_sent`.
- **UI:** Inbox rows with a 'waiting to send' label; Offline settings list with counts.
- **Repo placement:** `packages/core/src/platform/capture-outbox.ts` (new), tests `packages/core/tests/capture-outbox.test.ts` (new)
- **Dependencies:** OFL-001, EXN-004
- **Acceptance:**
  - [ ] A note captured offline appears in the inbox at once with 'waiting to send'.
  - [ ] After going online it is sent once and the label disappears.
  - [ ] The 201st item is refused with a message and nothing is lost.
  - [ ] Signing in as another account does not send the first account's items.
  - [ ] Killing the browser mid send and reopening sends the item once.
- **Test plan:** Tests with a fake IndexedDB and fake fetch: `offline_capture_queued_with_client_id`, `drain_on_online_event`, `drain_on_30s_timer`, `cap_200_refuses_201st`, `other_account_items_not_sent`, `crash_mid_send_no_duplicate`. Manual: offline capture then reconnect.
- **Sources:** `apps/web/public/sw.js` (non GET not handled, verified); design only for the outbox.
- **Baseline:** `[ ]` no outbox exists; the absence of write caching in `apps/web/public/sw.js` is verified.
- **Arabic and RTL:** Labels exist in both languages.

### SWK-003 Push subscription flow

- **Parent / sub-features:** SWK-001.
- **What it does:** Turning on push follows the existing subscribe function and is only ever started by a user action.
- **Rules and edge cases:**
  1. Verified: `isPushSupported()` needs service worker, `PushManager` and `Notification` in the window; `subscribeToPush(vapidPublicKey)` calls `Notification.requestPermission()` first and returns null unless the answer is granted.
  2. It then gets the registration, returns the existing subscription as JSON if there is one, or subscribes with `userVisibleOnly: true` and the converted VAPID key and returns that JSON string.
  3. Rule: `subscribeToPush` is called only from a button press, never on load; the page explains what notifications will be sent before the browser prompt.
  4. If permission is denied the settings row shows 'Blocked in the browser' with instructions, and the app does not ask again until the user presses the button.
  5. The returned subscription JSON is sent to the server over HTTPS once and stored for this device; unsubscribing deletes it on the server.
  6. The status shown is derived the same way as `webPushStatus`: granted only if permission is granted and an active subscription exists (verified in `apps/web/src/platform/permissions.ts`).
  7. Delivery is still gated by the notification gate (PSH-004): quiet hours, do not disturb and the daily cap.
- **Data:** Server table `push_subscriptions(device_id, endpoint, keys_json, created_at)` (migration `085` placeholder).
- **API and events:** `POST /api/push/subscribe`, `DELETE /api/push/subscribe`. Event `push.subscribed`.
- **UI:** A settings row with status text (Granted, Not set up, Blocked), a Turn on button and a Turn off button; a test notification button.
- **Repo placement:** `packages/core/src/platform/push.ts` (new), tests `packages/core/tests/push.test.ts` (new)
- **Dependencies:** PSH-004, GTE-001
- **Acceptance:**
  - [ ] No permission prompt appears on page load.
  - [ ] After granting, status shows Granted and one subscription exists.
  - [ ] Pressing Turn on twice creates one subscription.
  - [ ] With permission denied the row says Blocked and no new prompt is attempted.
  - [ ] Turn off removes the server row.
- **Test plan:** Unit with stubbed `Notification` and `PushManager`: `no_prompt_without_user_action`, `denied_returns_null`, `existing_subscription_reused`, `subscribe_uses_userVisibleOnly`, `status_granted_needs_permission_and_subscription`, `unsubscribe_removes_server_row`.
- **Sources:** `apps/web/src/platform/pwa.ts` (`isPushSupported`, `subscribeToPush`, `isPushSubscribed`) and `apps/web/src/platform/permissions.ts` (`webPushStatus`), both read.
- **Baseline:** `[~]` the subscribe functions and the status derivation exist (`apps/web/src/platform/pwa.ts`, `apps/web/src/platform/permissions.ts`, verified). The server table, endpoints and settings row are `[ ]`.
- **Arabic and RTL:** Prompts are explained in both languages before the browser prompt.

### SWK-004 Notification click and tags

- **Parent / sub-features:** SWK-001.
- **What it does:** Clicking a notification opens the right screen in the existing window, records the click without blocking, and uses tags so related notifications do not stack.
- **Rules and edge cases:**
  1. Verified: the `push` handler shows a notification with title default 'Learning HUB', icon and badge `/icon-192.png`, `tag` default 'lh-reminder', and `data.url` default '/'.
  2. Verified: on click the notification closes, a fire and forget `POST /api/reminders/click` sends `{reminderLogId, kind, actionUrl}` with errors swallowed, and an open window of this origin is navigated and focused, otherwise a new window opens.
  3. A notification with the same `tag` replaces the previous one, so capture follow ups must use a tag per capture (`capture-<id>`) and summaries use `capture-summary`; the default tag would hide earlier reminders.
  4. The click must work with the app closed and with the app on a different screen; focus goes to the destination heading (TRF-002).
  5. The click record is telemetry only and never blocks opening; a failed POST is ignored.
  6. The notification text follows the same minimal privacy setting as PSH-006: generic text when the user chose private lock screen text.
  7. A notification whose target no longer exists opens a 'This item was deleted' screen with a link home.
- **Data:** Existing table behind `/api/reminders/click` (server) stores clicks by `reminderLogId`; no change.
- **API and events:** `POST /api/reminders/click` (verified call). Payload for capture follow ups adds `kind: 'capture_followup'`.
- **UI:** The notification, then the app screen with focus on its heading.
- **Repo placement:** the `push` handler and the `notificationclick` listener in `apps/web/public/sw.js` (tag default `lh-reminder`, POST `/api/reminders/click`). Not built: per-capture tags, the deleted-target screen and private text.
- **Dependencies:** SWK-003, PSH-004
- **Acceptance:**
  - [ ] Two capture follow ups with different tags both stay visible; two with the same tag collapse to one.
  - [ ] Clicking while the app is open navigates that window instead of opening a second one.
  - [ ] With the network down the click still opens the app.
  - [ ] A deleted target shows the explanation screen.
  - [ ] The click POST failure does not delay opening.
- **Test plan:** Worker tests with a fake `clients`: `click_focuses_existing_window_and_navigates`, `click_opens_window_when_none`, `click_post_failure_ignored`, `same_tag_replaces_previous`, `different_tags_stack`, `default_url_slash`. Manual on Android Chrome.
- **Sources:** `apps/web/public/sw.js` (push and notificationclick handlers, read in full).
- **Baseline:** `[x]` push display and click handling exist (`apps/web/public/sw.js`, verified). Per capture tags, deleted target screen and private text are `[ ]`.
- **Arabic and RTL:** Notification body text uses the user's language when the server sends it; right to left rendering is up to the OS.
