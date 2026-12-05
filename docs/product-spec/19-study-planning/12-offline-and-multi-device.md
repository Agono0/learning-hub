# 19.12 The plan offline, and across devices

**Status:** reachable - `apps/web/app/settings/storage/page.tsx` exists and the import graph reaches it; `packages/core/tests/planner-conflicts.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on PLN-101..207 and REL-104. Grounded in the session and plan model in `packages/core/src/study-session/model.ts` and the block and task tables in `packages/db/src/schema.ts`. Offline support does not exist in the repo; the entries state what is missing. The rule across this file is that the device never invents a server state, and a conflict is shown to the user rather than resolved by a guess.

### PLN-210 Reading the plan with no connection

- **Parent / sub-features:** PLN-140. Children PLN-211 (offline sessions).
- **What it does:** The planner opens with the last known plan when there is no connection, and it says when that plan was last synced instead of pretending it is current.
- **Rules and edge cases:**
  - 1. The last synced plan is stored on the device with the time it was fetched.
  - 2. The planner shows a stale line with that time whenever the device is offline or the last sync is older than 15 minutes (`proposal`).
  - 3. Blocks and tasks can be read, and an edit made offline is queued and shown as pending rather than applied as if confirmed.
  - 4. A pending edit is marked on the block itself, so a user can see what is not yet saved to the server.
  - 5. The stale line never blocks reading or starting a session, because a plan is useful offline.
  - 6. The stored plan is replaced on each successful sync and never merged, because the server is the source for the plan shape.
  - 7. The stored plan is deleted on sign out and on account deletion, matching REL-604.
  - 8. A device with no stored plan and no connection shows one line saying the plan has not been downloaded yet, not an empty grid.
- **Data:** local store: `plan_cache` with the fetched time (`new`).
- **API and events:** none new; the existing plan read is cached.
- **UI:** stale line and pending markers on the planner.
- **Repo placement:** `apps/web/src/lib/plan-cache.ts` (`new`).
- **Dependencies:** PLN-140, REL-104, SOC-605.
- **Acceptance:**
  - [ ] The planner opens offline with the last synced plan and its time.
  - [ ] An offline edit is marked pending, not applied as confirmed.
  - [ ] A device with no cache says so instead of showing an empty grid.
  - [ ] The cache is deleted on sign out.
- **Test plan:** an offline test with a stored plan asserting the stale line; a test that an edit is queued; a test that sign out clears the store.
- **Sources:** our design; the block and task tables are read from `packages/db/src/schema.ts`.
- **Baseline:** `[ ]` no offline cache exists.
- **Arabic and RTL:** The stale line is translated; times use locale digits; pending markers are labels, not colour only.

### PLN-211 A study session that works offline

- **Parent / sub-features:** PLN-210, PLN-130. Children PLN-212 (queue).
- **What it does:** A session can run with no connection on cards already downloaded, and the reviews are queued and sent when the connection returns, with the count shown.
- **Rules and edge cases:**
  - 1. A deck is downloaded on demand or by the user marking it offline, and the download states the card count and the size.
  - 2. A session offline grades cards locally using the same scheduler rules, so the order is what the server would have given for those cards.
  - 3. Reviews are queued with their own timestamps from the device, and the queue is sent in order on reconnect.
  - 4. The queue shows its count on the session screen and in settings, so a user knows work is unsent.
  - 5. A queued review keeps the time it was answered, and the server records that time rather than the arrival time, because the schedule depends on it.
  - 6. A device clock that is far off is flagged: a review timestamped more than 24 hours in the future or 30 days in the past is queued but marked suspect and shown to the user.
  - 7. The offline card limit is the session card cap of 100 (`STUDY_SESSION_LIMITS.maxCards`) per session, and a download larger than the storage budget is refused with the budget named.
  - 8. The local card store is deleted on sign out and holds no other user's data.
- **Data:** local store: `offline_cards`, `review_queue` (`new`).
- **API and events:** `POST /api/session/reviews/batch`. Events: none new.
- **UI:** offline badge, queue count and a download action per deck.
- **Repo placement:** `packages/core/src/study-session/offline.ts` (`new`), `apps/web/src/lib/review-queue.ts` (`new`).
- **Dependencies:** PLN-210, PLN-130, PLN-191.
- **Acceptance:**
  - [ ] An offline session grades with the same rules as online.
  - [ ] Queued reviews carry their answered time and the server records it.
  - [ ] A suspect timestamp is flagged and shown.
  - [ ] The local store is deleted on sign out.
- **Test plan:** a test that offline grading matches the online scheduler for the same card set; a queue test asserting the answered time is sent; a clock skew test; a sign out test.
- **Sources:** our design; the card cap is read from `packages/core/src/study-session/model.ts`.
- **Baseline:** `[ ]` no offline session exists.
- **Arabic and RTL:** The offline badge is a translated label; the queue count uses locale digits; card content keeps its direction offline.

### PLN-212 Sending the queue without double counting

- **Parent / sub-features:** PLN-211. Children PLN-213 (conflicts).
- **What it does:** A queued review is sent once, and a retry after a partial success does not create a second review, so a flaky connection does not inflate the user's counts.
- **Rules and edge cases:**
  - 1. Each queued review has a client generated id, and the server refuses a duplicate id.
  - 2. The batch is sent in order and the client removes a review from the queue only after the server confirms that id.
  - 3. A batch that fails halfway keeps the unconfirmed reviews and re-sends them, and the confirmed ones are not sent again.
  - 4. The server's confirmation lists the ids it accepted, so the client knows exactly what to drop.
  - 5. A review whose id the server has already seen is reported as already applied and dropped from the queue, not counted again.
  - 6. The daily cap and the target counts read from the server's records, so a queue sent late counts toward the day it was answered.
  - 7. The batch is capped at 200 reviews per request (`proposal`), and a larger queue is sent in several batches.
  - 8. A queue older than 30 days is refused at send with a stated message, because a month old review is not a reliable data point.
- **Data:** `review_queue` locally; the server stores the client id on the review row (`new` column).
- **API and events:** `POST /api/session/reviews/batch` (from PLN-211).
- **UI:** queue count and a stated message when a batch fails.
- **Repo placement:** `packages/core/src/study-session/queue-send.ts` (`new`).
- **Dependencies:** PLN-211, PLN-191, REL-104.
- **Acceptance:**
  - [ ] A duplicate client id is refused and dropped, not counted twice.
  - [ ] A partial failure re-sends only unconfirmed reviews.
  - [ ] The batch cap is enforced.
  - [ ] A queue older than 30 days is refused with a message.
- **Test plan:** a batch test with a duplicate id; a partial failure test asserting the confirmed ids are dropped; a test at the cap; a fake clock test for the 30 day rule.
- **Sources:** our design; the cap rule follows PLN-191.
- **Baseline:** `[ ]` no queue exists.
- **Arabic and RTL:** The failure message is translated; the queue count uses locale digits.

### PLN-213 Two devices editing the plan at once

- **Parent / sub-features:** PLN-212, PLN-182. Children PLN-214.
- **What it does:** When the same block is edited on two devices, the app shows both versions and asks, rather than letting the last save win silently.
- **Rules and edge cases:**
  - 1. Every block carries a version number, and a save includes the version it was based on.
  - 2. A save based on an older version is refused with the current version returned, and the client shows both.
  - 3. The conflict screen shows the two versions field by field for the fields that differ, with times and the device label.
  - 4. The user picks one version, or picks per field, and the chosen result becomes a new version.
  - 5. A conflict never deletes a block; the worst case is that one edit is discarded by the user's own choice.
  - 6. A conflict older than 7 days (`proposal`) is auto-resolved to the server version with a notice, because an unanswered conflict blocks the block from syncing.
  - 7. The conflict is recorded with the counts of fields chosen from each side, and no content.
  - 8. Blocks edited only on one device never produce a conflict, and a test asserts that the common path has no conflict prompt.
- **Data:** `blocks.version` (`new` column); `plan_conflicts` (`new`): block_id, a_version, b_version, resolution, resolved_at.
- **API and events:** existing block save gains the version check. Events: `plan.conflict` (`new`).
- **UI:** conflict sheet on the planner.
- **Repo placement:** `packages/core/src/planner/conflicts.ts` (`new`).
- **Dependencies:** PLN-182, PLN-110, REL-104.
- **Acceptance:**
  - [ ] A save based on an older version is refused with the current version.
  - [ ] The conflict screen shows differing fields only.
  - [ ] A conflict never deletes a block.
  - [ ] An unanswered conflict resolves to the server version after 7 days with a notice.
- **Test plan:** a two client test producing a conflict; a test that the field diff lists only differences; a fake clock test for the 7 day resolution.
- **Sources:** our design; the conflict shape follows the double edit rule in PLN-172.
- **Baseline:** `[ ]` blocks carry no version.
- **Arabic and RTL:** The conflict sheet reads right to left with the two columns in reading order; times use locale digits; device labels are translated where they are generic.

### PLN-214 The same session on two devices

- **Parent / sub-features:** PLN-213, PLN-130. Children PLN-215.
- **What it does:** A session started on one device can be seen as active on another, and the second device offers to take over rather than starting a second session silently.
- **Rules and edge cases:**
  - 1. An active session is recorded on the server with the device label and the start time.
  - 2. A second device opening the study screen sees the active session and offers resume here or start a new one, with the counts so far.
  - 3. Taking over marks the first device's session as handed over, and the first device stops counting on its next interaction.
  - 4. Two sessions running at once are allowed but flagged in the day's counts, and the day target counts each review once because the reviews are distinct rows.
  - 5. The handover is recorded with both device labels and the time.
  - 6. A session with no interaction for 30 minutes (`proposal`) is marked idle and does not count as active, so a forgotten tab does not block the other device.
  - 7. Handing over never loses answered reviews; they are already rows on the server or in the queue (PLN-212).
  - 8. The device label is a generic platform name, not a device identifier, and it is not stored beyond the session record.
- **Data:** `active_sessions` (`new`): user_id, device_label, started_at, last_seen_at, state.
- **API and events:** `POST /api/session/handover`. Events: `session.handed_over` (`new`).
- **UI:** take over sheet on the study screen.
- **Repo placement:** `packages/core/src/study-session/handover.ts` (`new`).
- **Dependencies:** PLN-130, PLN-212, REL-104.
- **Acceptance:**
  - [ ] A second device offers take over or new, with counts shown.
  - [ ] Taking over stops the first device counting.
  - [ ] An idle session stops blocking after 30 minutes.
  - [ ] The device label is generic and not stored beyond the session.
  - [ ] Handing over loses no answered review.
- **Test plan:** a two device test producing a handover; a fake clock test for the idle rule; a test that answered reviews survive the handover.
- **Sources:** our design; the queue rule restates PLN-212.
- **Baseline:** `[ ]` no active session record exists.
- **Arabic and RTL:** The take over sheet reads right to left; counts use locale digits; device labels are shown as plain words.

### PLN-215 Notifications when the phone was offline

- **Parent / sub-features:** PLN-214, PLN-141. Children PLN-216.
- **What it does:** A reminder that could not be delivered while the device was offline is not dumped on the user all at once when it reconnects; the app keeps the newest and drops the stale ones with a count.
- **Rules and edge cases:**
  - 1. Reminders queued while offline are delivered on reconnect only if their time is within the last 60 minutes (`proposal`).
  - 2. Older queued reminders are dropped and the app says how many were dropped in one line in the notice centre.
  - 3. The rule applies per reminder kind, and a safety or account notice is never dropped by it.
  - 4. A dropped reminder never reappears later, and the delivery record from PLN-141 is updated so a duplicate cannot fire.
  - 5. The drop count is recorded locally and sent once as a diagnostic, with no reminder content.
  - 6. The user can turn the drop behaviour off and receive everything late, and the screen says what that means.
  - 7. The window is one constant and the copy reads it, so the stated time matches the behaviour.
  - 8. A reminder for a block that has since moved or been deleted is dropped regardless of time, matching PLN-141.
- **Data:** local delivery record from PLN-141; a `dropped_count` (`new`) field.
- **API and events:** none new.
- **UI:** the one line in the notice centre and the setting.
- **Repo placement:** `apps/web/src/lib/reminder-reconcile.ts` (`new`).
- **Dependencies:** PLN-141, PLN-214, REL-503.
- **Acceptance:**
  - [ ] Reminders older than the window are dropped with a count.
  - [ ] Safety and account notices are never dropped.
  - [ ] A dropped reminder never fires later.
  - [ ] The copy reads the same constant as the rule.
- **Test plan:** a fake clock test with a queue spanning the window; a test that a safety notice survives; a test that the constant is shared.
- **Sources:** our design; the delivery record and dedupe rule restate PLN-141.
- **Baseline:** `[ ]` no reconcile path exists.
- **Arabic and RTL:** The drop line is translated; the count uses locale digits.

### PLN-216 Signing in on a new device

- **Parent / sub-features:** PLN-215, SOC-605. Children PLN-217.
- **What it does:** A new device starts with nothing cached, states what it will download, and never shows another device's cached data, even briefly.
- **Rules and edge cases:**
  - 1. A new device has no plan cache and no offline cards, and the study screen says a download is needed before an offline session.
  - 2. The first sync states the counts it will download, and nothing downloads without the user starting it or opening a deck.
  - 3. The device list shows the signed in devices with their generic labels and last seen time, and any device can be signed out from any other.
  - 4. Signing out a device clears its caches on the next time it reaches the server, and the app says that a device that never reconnects keeps its local copy until it does.
  - 5. A device that was signed out cannot sync, and its queued reviews are refused with a stated message rather than silently dropped.
  - 6. The device list is capped at 10 devices and an eleventh sign in requires removing one, so a list does not grow forever.
  - 7. No device fingerprint, advertising id or hardware identifier is collected for the list; the label is a platform name the user can rename.
  - 8. The list is visible only to the account owner and to support under a grant, matching REL-508.
- **Data:** `devices` (`new`): user_id, label, platform, first_seen_at, last_seen_at, signed_out_at.
- **API and events:** `POST /api/devices/:id/sign-out`. Events: `device.signed_out` (`new`).
- **UI:** device list in settings.
- **Repo placement:** `packages/core/src/account/devices.ts` (`new`).
- **Dependencies:** PLN-210, SOC-605, REL-508.
- **Acceptance:**
  - [ ] A new device starts with no cache and says a download is needed.
  - [ ] Signing out clears caches on the next reach, and the limit is stated.
  - [ ] A signed out device's queued reviews are refused with a message.
  - [ ] No hardware identifier is collected.
- **Test plan:** a test that a fresh store has no cache; a test that a signed out device's batch is refused; a test at the 10 device limit; a review that no fingerprint field exists.
- **Sources:** our design; the grant rule restates REL-508.
- **Baseline:** `[ ]` no device list exists.
- **Arabic and RTL:** The device list reads right to left; platform labels are translated where generic; times use locale digits.

### PLN-217 What the device keeps, and for how long

- **Parent / sub-features:** PLN-216, REL-601. Children none.
- **What it does:** One screen lists what the app stores on the device, how big it is and how to clear it, because local data is the part a user cannot see.
- **Rules and edge cases:**
  - 1. The screen lists the plan cache, offline cards, the review queue and the reminder record, each with its size and last update.
  - 2. Clearing one item is one action, and clearing everything is one action with a confirm that names the queue count if it is not empty.
  - 3. Clearing the plan cache does not clear offline cards, and the screen says what each one affects.
  - 4. Clearing the review queue requires a confirm that says unsent reviews will be lost, and the count is shown.
  - 5. The screen is available offline, because that is when it matters.
  - 6. Signing out clears everything, and the screen says so before the sign out.
  - 7. The screen never offers to clear server data; it says plainly that it only affects this device.
  - 8. A device storage figure is shown as a total, and the app warns once when local data passes a stated size.
- **Data:** local only; sizes computed from the stores.
- **API and events:** none.
- **UI:** `apps/web/app/settings/storage/page.tsx` (`new`).
- **Repo placement:** `apps/web/src/lib/local-storage-view.ts` (`new`).
- **Dependencies:** PLN-210, PLN-212, PLN-216, REL-601.
- **Acceptance:**
  - [ ] Every local store appears with a size and a last update.
  - [ ] Clearing the queue requires a confirm with the count.
  - [ ] The screen works offline.
  - [ ] The screen states that it affects this device only.
- **Test plan:** a test that each store appears; a test that the queue clear needs the confirm; an offline render test; a test at the size warning threshold.
- **Sources:** our design; the retention idea restates REL-601 for local data.
- **Arabic and RTL:** Sizes use locale digits with the unit in words; the screen reads right to left; the confirm text is translated.
