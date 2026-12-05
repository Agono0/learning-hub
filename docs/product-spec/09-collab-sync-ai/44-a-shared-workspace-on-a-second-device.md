# 09.44 A shared workspace on a second device

**Status:** reachable - `packages/db/src/schema.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against `packages/db/src/sync.ts` (`mergeBackup`, `sha:` blob identity), `packages/db/src/schema.ts` (`user_settings`, `deletedAt` on pages), COL-094 (push subscription lifecycle), COL-095 (which device receives a push), HIS-034 (sync and conflicts), HIS-450 (member settings sync). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A member opens the same shared workspace on a phone and a laptop. Presence, drafts, the offline queue and notification routing all have per-device state, and nothing says which device owns what. These entries state it.

### COL-470 Which device is "active"

- **Parent / sub-features:** parent COL-095, children COL-470.1 to COL-470.3
- **What it does:** States which of a member's devices receives a push and which one presence shows.
- **Rules and edge cases:**
  1. A push goes to the device most recently used, and to all of the member's devices when the event class is a mention (COL-096).
  2. Presence shows one row per member, not one per device, with the device label of the most recent session.
  3. Two devices both open on the same page show one presence row and no double cursor.
  4. A device that has not synced in 7 days is not counted as present (proposal).
  5. A device removed from the account stops receiving pushes immediately (COL-094).
  6. A test asserts the single presence row and the seven-day rule.
- **Data:** device rows with last-seen time; no new table.
- **API and events:** `POST /api/devices/presence`; no new event.
- **UI:** one presence avatar per member with a device label on hover.
- **Repo placement:** `packages/core/src/devices/presence.ts` (new).
- **Dependencies:** COL-095, COL-096, COL-094.
- **Acceptance:**
  - [ ] The most recent device gets the push.
  - [ ] Mentions reach all devices.
  - [ ] Presence is one row per member.
  - [ ] A seven-day idle device is not present.
- **Test plan:** unit tests per rule; a two-device presence test.
- **Sources:** none external; the 7-day window is our proposal.
- **Baseline:** [~] Presence exists per session; device routing has no stated rule.
- **Arabic and RTL:** Device labels keep their own direction.

### COL-471 A draft that exists on two devices

- **Parent / sub-features:** parent COL-470, children COL-471.1 to COL-471.2
- **What it does:** States what happens when a member types in the same page on two devices.
- **Rules and edge cases:**
  1. Drafts are per device and never merge.
  2. The second device opening a page with an unsent draft shows the draft with a label naming the device and time.
  3. A member can discard the other device's draft and the discard is recorded on that device.
  4. A draft older than 7 days is dropped without a prompt (proposal).
  5. A draft is never sent automatically on reconnect, because the member did not press save.
  6. A test asserts no merge and the no-auto-send rule.
- **Data:** draft rows keyed by page and device; no new table.
- **API and events:** draft endpoint; no new event.
- **UI:** a draft banner naming the device.
- **Repo placement:** `packages/core/src/devices/drafts.ts` (new).
- **Dependencies:** COL-470, HIS-282.
- **Acceptance:**
  - [ ] Drafts stay per device.
  - [ ] The label names device and time.
  - [ ] Discarding is recorded.
  - [ ] No draft sends itself.
- **Test plan:** unit tests per rule; a reconnect test.
- **Sources:** none external; the 7-day drop is our proposal.
- **Baseline:** [ ] Drafts are not tied to a device.
- **Arabic and RTL:** The draft banner is Arabic-ready; draft text keeps its own direction.

### COL-472 Two queues, one workspace

- **Parent / sub-features:** parent COL-470, children COL-472.1 to COL-472.2
- **What it does:** States how two devices' offline queues interact on the same shared content.
- **Rules and edge cases:**
  1. Each device keeps its own queue and drains in its own order (HIS-280).
  2. Two devices editing the same block offline produce a conflict record on the second drain (HIS-034).
  3. A device that drains a page first does not remove the other device's queued items.
  4. The member sees the conflict once, on the device that drained second.
  5. Discarding a queued item on one device does not touch the other's queue.
  6. A test asserts the independent queues and the single conflict notice.
- **Data:** none.
- **API and events:** queue drain; no new event.
- **UI:** the queue list is per device.
- **Repo placement:** `packages/core/src/devices/queues.ts` (new).
- **Dependencies:** COL-470, HIS-280, HIS-034.
- **Acceptance:**
  - [ ] Queues are independent.
  - [ ] A same-block conflict is recorded once.
  - [ ] Draining does not clear the other device.
  - [ ] Discard is local.
- **Test plan:** unit tests per rule; a two-device conflict test.
- **Sources:** none external.
- **Baseline:** [ ] No rule exists for two queues over the same content.
- **Arabic and RTL:** The conflict notice is Arabic-ready.

### COL-473 Signing out on one device

- **Parent / sub-features:** parent COL-470, children COL-473.1 to COL-473.2
- **What it does:** States what a sign-out on one device does to the other device's session and queue.
- **Rules and edge cases:**
  1. Signing out on one device leaves the other device signed in.
  2. Signing out everywhere ends all sessions and clears every queue (HIS-284).
  3. A sign-out with queued items warns with the count and offers to keep them for the next sign-in (proposal).
  4. Kept items are held for 30 days and then dropped.
  5. A sign-out never deletes content already synced.
  6. A test asserts the single-device sign-out and the kept-item window.
- **Data:** none.
- **API and events:** sign-out path; no new event.
- **UI:** the warning names the count and the window.
- **Repo placement:** `packages/core/src/devices/signout.ts` (new).
- **Dependencies:** COL-470, HIS-284.
- **Acceptance:**
  - [ ] One-device sign-out leaves the other signed in.
  - [ ] Sign-out everywhere clears all queues.
  - [ ] The warning states the count.
  - [ ] Kept items last 30 days.
- **Test plan:** unit tests per rule; a two-device test.
- **Sources:** none external; the 30-day hold is our proposal.
- **Baseline:** [ ] Sign-out behaviour per device is not stated.
- **Arabic and RTL:** The warning is Arabic-ready.

### COL-474 A page open on both devices

- **Parent / sub-features:** parent COL-470, children COL-474.1 to COL-474.2
- **What it does:** States what each device shows when the other device changes the same page.
- **Rules and edge cases:**
  1. A change from the other device appears on the open page within the same presence channel (COL-191).
  2. The change is not announced as a notification, because it is the member's own edit.
  3. A member's own edits from another device are attributed to the member and not marked as another author.
  4. Scroll position stays per device.
  5. A version saved on one device appears in the other device's version list without a reload.
  6. A test asserts no notification for own edits and the per-device scroll.
- **Data:** none.
- **API and events:** presence channel; no new event.
- **UI:** none beyond the page itself.
- **Repo placement:** `packages/core/src/devices/same-page.ts` (new).
- **Dependencies:** COL-470, COL-191, HIS-029.
- **Acceptance:**
  - [ ] Changes propagate within the channel.
  - [ ] Own edits do not notify.
  - [ ] Attribution stays the member.
  - [ ] Scroll position is per device.
- **Test plan:** unit tests per rule; a propagation test.
- **Sources:** none external.
- **Baseline:** [ ] No rule covers the same page open on two devices.
- **Arabic and RTL:** None beyond the page's own direction.

### COL-475 Removing a device

- **Parent / sub-features:** parent COL-470, children COL-475.1 to COL-475.2
- **What it does:** States what removing a device from the account does to its data and its access.
- **Rules and edge cases:**
  1. Removing a device ends its session and its push subscription.
  2. Cached content on that device is deleted at its next connection, not by remote command.
  3. A removed device's queued items are dropped and the count is stated to the member.
  4. Shared links opened on the removed device stop working because the session is gone.
  5. Removing the last device is allowed and the member is warned that pushes stop.
  6. A test asserts the dropped count and the last-device warning.
- **Data:** none.
- **API and events:** `DELETE /api/devices/:id`; event `device.removed`.
- **UI:** a device list with a remove action.
- **Repo placement:** `packages/core/src/devices/remove.ts` (new).
- **Dependencies:** COL-470, COL-094, HIS-283.
- **Acceptance:**
  - [ ] Session and subscription end.
  - [ ] Cache clears at next connection.
  - [ ] The dropped count is stated.
  - [ ] The last-device warning appears.
- **Test plan:** unit tests per rule; a last-device test.
- **Sources:** none external.
- **Baseline:** [ ] No device removal path exists.
- **Arabic and RTL:** The device list is Arabic-ready.
