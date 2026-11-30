# 09.26 Collaboration on a slow or metered connection

Repo facts checked at commit 37105ab against `apps/web/public/sw.js` (service worker cache), `apps/worker/src/study-room.ts` (presence and room messages over a websocket, `MAX_REMEMBERED_JTIS = 1000`), `apps/worker/src/validation.ts` (`WS_MAX_MESSAGE_CHARS = 4096`, `ROOM_MAX_PARTICIPANTS = 50`), COL-002 (presence states and heartbeat), COL-014 (collaboration queue while offline), COL-194 (memory and storage on a busy shared page), HIS-039 (sync on metered connections). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

Collaboration assumes a connection that keeps up. On a phone in a lecture hall on a metered plan, presence traffic, cursor updates and live comments compete with the page itself. These entries state what degrades first and how a member can tell the app to spend less.

### COL-290 A member can say the connection is expensive

- **Parent / sub-features:** parent COL-000 (collaboration epic), children COL-290.1 to COL-290.3
- **What it does:** Adds one setting per device that reduces collaboration traffic, with a stated list of what turns off.
- **Rules and edge cases:**
  1. The setting has three values: full, reduced, minimal, with reduced as the default on a metered connection the platform reports.
  2. Reduced turns off live cursors and selections (COL-003) and slows presence heartbeat to once a minute.
  3. Minimal also turns off live presence beyond a single "others are here" count, and stops comment typing indicators.
  4. The setting states its effect as a short list of what is off, not as a traffic number the learner cannot check.
  5. Editing and comments keep working in every mode; only presence and cursor traffic changes.
  6. A mode change takes effect on the next connection, and the UI says so rather than pretending it applied instantly.
  7. A device on a metered connection shows a one-time hint with the setting, and never a repeated nag.
  8. A test asserts reduced disables cursors and keeps edits, and that minimal keeps one presence count.
- **Data:** per-device setting `collab_traffic_mode`; no server columns.
- **API and events:** the mode is sent on connect so the server can skip presence fan-out; no new event.
- **UI:** a control in settings with the three values and the effect list; a one-time hint banner.
- **Repo placement:** `packages/core/src/collab/traffic-mode.ts` (new); worker presence fan-out in `apps/worker/src/study-room.ts`; component `apps/web/src/components/settings/CollabTraffic.tsx` (new).
- **Dependencies:** COL-002, COL-003, HIS-039, COL-014.
- **Acceptance:**
  - [ ] Reduced turns off cursors and keeps editing.
  - [ ] Minimal keeps one presence count.
  - [ ] The effect list is shown with the setting.
  - [ ] The hint appears once per device.
- **Test plan:** unit tests per mode; a worker test asserting no cursor fan-out in reduced; a component test for the hint.
- **Sources:** none external.
- **Baseline:** [ ] No traffic mode exists; presence and cursors always run.
- **Arabic and RTL:** Mode names and the effect list are Arabic-ready; nothing in the control depends on direction.

### COL-291 What loads first on a slow connection

- **Parent / sub-features:** parent COL-290, children COL-291.1 to COL-291.2
- **What it does:** Fixes the order in which a shared page fills in, so a member can start reading text before images and previews arrive.
- **Rules and edge cases:**
  1. Order is: page text, comment counts, comment text, attachment names, attachment previews, images inside the page.
  2. A placeholder reserves the height of every deferred element, so the page does not jump when they arrive (COL-194).
  3. An image that has not loaded shows its alt text when one exists and a neutral block when it does not.
  4. A preview fetch is skipped entirely in minimal mode, with a name and a size shown instead.
  5. A member scrolling to a deferred element promotes it to the front of the queue.
  6. A failed image is retried once on the next page open, not on a timer.
  7. A test asserts the order and that placeholders reserve height.
- **Data:** none.
- **API and events:** none.
- **UI:** placeholders with reserved height; alt text in the image slot.
- **Repo placement:** page renderer in `apps/web/src/components/`; `apps/web/public/sw.js` caching for previews.
- **Dependencies:** COL-290, COL-194, COL-113, COL-205.
- **Acceptance:**
  - [ ] Text renders before comment counts and previews.
  - [ ] Placeholders reserve height.
  - [ ] Minimal mode skips previews.
  - [ ] A failed image retries once on next open.
- **Test plan:** a render-order test with a throttled fetch stub; a layout-shift check; a minimal-mode test.
- **Sources:** none external.
- **Baseline:** [~] The service worker caches assets; there is no stated fill order and no reserved-height placeholder.
- **Arabic and RTL:** Alt text keeps the language of the page; placeholders mirror in RTL and never force a direction on their content.

### COL-292 Presence that does not flood a slow link

- **Parent / sub-features:** parent COL-290, children COL-292.1 to COL-292.2
- **What it does:** Batches presence updates and drops cursor moves that cannot arrive in time, so a busy page does not spend its bandwidth on who is typing.
- **Rules and edge cases:**
  1. Presence updates are batched to at most one message per 5 seconds per page (proposal), carrying a full list rather than a delta.
  2. A cursor move is dropped when a newer move for the same member is already queued.
  3. A dropped move is not retried; the next move supersedes it.
  4. A member leaving is sent immediately, outside the batch, because a stale presence is worse than a missing one.
  5. A batch over the message limit is split, never truncated (`WS_MAX_MESSAGE_CHARS`).
  6. Presence state for a member who has not sent a heartbeat within three intervals is shown as away, then removed.
  7. A test asserts the 5-second batch, the drop of superseded moves and the immediate leave.
- **Data:** none.
- **API and events:** presence messages on the existing websocket; no new event.
- **UI:** presence dots and the "others are here" count.
- **Repo placement:** `packages/core/src/collab/presence-batch.ts` (new); `apps/worker/src/study-room.ts`.
- **Dependencies:** COL-290, COL-002, COL-003, COL-191.
- **Acceptance:**
  - [ ] Presence batches at 5 seconds.
  - [ ] A superseded cursor move is dropped.
  - [ ] A leave is sent immediately.
  - [ ] A member without heartbeats ages to away, then leaves.
- **Test plan:** unit tests with a fake clock; a batching test at the message limit; an ageing test.
- **Sources:** none external; the 5-second batch is our proposal.
- **Baseline:** [~] Presence and cursors are sent per change; there is no batching and no supersede rule.
- **Arabic and RTL:** No direction-specific behavior; the presence count uses Western digits.

### COL-293 A page that cannot keep live collaboration

- **Parent / sub-features:** parent COL-290, children COL-293.1 to COL-293.2
- **What it does:** Drops a page from live mode to a queued mode when the connection cannot sustain it, and says which mode the member is in.
- **Rules and edge cases:**
  1. Three failed sends or a round trip over 5 seconds (proposal) move the page to queued mode.
  2. Queued mode keeps editing local, queues changes and sends them when a send succeeds (COL-014).
  3. The page states the mode in one line with the time of the last successful send.
  4. Returning to live mode happens after two consecutive successful sends, never on a timer alone.
  5. A member in queued mode is shown to others as editing offline, not as absent (COL-002).
  6. A conflict found on reconnect is shown as a conflict, never merged silently (HIS-040).
  7. A test asserts the transition on three failures and the return on two successes.
- **Data:** local mode state; no server columns.
- **API and events:** mode change is local; the server learns of it through presence.
- **UI:** one line under the page title stating the mode and the last send time.
- **Repo placement:** `packages/core/src/collab/mode.ts` (new); page header in `apps/web/src/components/`.
- **Dependencies:** COL-290, COL-014, COL-002, HIS-040.
- **Acceptance:**
  - [ ] Three failures move the page to queued mode.
  - [ ] Two successes return it to live.
  - [ ] The mode line states the last send time.
  - [ ] Others see editing offline, not absent.
- **Test plan:** unit tests over the transitions; a presence test; a conflict-on-reconnect test.
- **Sources:** none external; the thresholds are our proposals.
- **Baseline:** [ ] There is one connection behavior with no stated mode or transition.
- **Arabic and RTL:** The mode line is Arabic-ready; the time uses the learner's calendar setting and Western digits.

### COL-294 Room behaviour on a weak link

- **Parent / sub-features:** parent COL-290, children COL-294.1 to COL-294.2
- **What it does:** Keeps a study room usable when messages arrive late, without pretending everyone saw the same thing at the same moment.
- **Rules and edge cases:**
  1. A room message sent while a member is disconnected is delivered on reconnect if the room still holds it, and marked as late.
  2. A late message is inserted at its send time, not at its arrival time, so the order matches what others saw.
  3. A member who misses more than the room remembers is told the history is partial and given the current participant count.
  4. A shared timer shows the server's remaining time, corrected on each message, not a local countdown that drifts (COL-084).
  5. A message over 4,096 characters is refused with the count, and a weak link does not change that.
  6. Joining a full room over a weak link still returns the full state rather than a timeout (COL-082).
  7. A test asserts late insertion order and that the timer corrects from the server value.
- **Data:** room messages already carry a send time; no new columns.
- **API and events:** existing room websocket messages; no new event.
- **UI:** a late label on messages that arrived after their send time; a partial-history line.
- **Repo placement:** `apps/worker/src/study-room.ts`, `packages/core/src/collab/room-order.ts` (new).
- **Dependencies:** COL-290, COL-084, COL-082, COL-085.
- **Acceptance:**
  - [ ] A late message is inserted at its send time and labelled.
  - [ ] A partial history is stated.
  - [ ] The timer corrects from the server.
  - [ ] A full room returns the full state, not a timeout.
- **Test plan:** unit tests over insertion order; a timer-drift test; a room-capacity test on a slow link stub.
- **Sources:** none external.
- **Baseline:** [~] Room messages carry a send time; there is no late label and no partial-history statement.
- **Arabic and RTL:** The late label is one translatable word; message text keeps its own direction and times use Western digits.

### COL-295 Measuring whether it helped

- **Parent / sub-features:** parent COL-290, children COL-295.1 to COL-295.2
- **What it does:** Records, per mode, the bytes and time a page open costs, so the modes can be shown to work rather than assumed.
- **Rules and edge cases:**
  1. A measurement records the mode, the page open duration, the bytes transferred and the count of deferred elements.
  2. Measurements are local, capped at 100 recent opens, and never uploaded automatically.
  3. A member can copy a measurement block the same way as the sync diagnostic (HIS-285).
  4. A measurement holds no content, no names and no addresses.
  5. The settings screen shows the median open time per mode over the last 20 opens, so the member can see the difference.
  6. A test asserts the cap and that the block holds no content.
- **Data:** local measurement list; nothing stored server-side.
- **API and events:** none.
- **UI:** a small table per mode on the settings screen.
- **Repo placement:** `packages/core/src/collab/measure.ts` (new); component `apps/web/src/components/settings/CollabTraffic.tsx` (new).
- **Dependencies:** COL-290, COL-291, HIS-285.
- **Acceptance:**
  - [ ] Measurements are capped at 100.
  - [ ] Nothing is uploaded automatically.
  - [ ] The median per mode is shown.
  - [ ] The block holds no content.
- **Test plan:** unit tests over the cap and the median; a content-absence test; a component test.
- **Sources:** none external.
- **Baseline:** [ ] No measurement exists for page open cost.
- **Arabic and RTL:** Durations and sizes use Western digits with localized units; the table mirrors in RTL.
