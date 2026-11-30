# 09.120 Room delivery and reconnect

Repo facts checked at commit 37105ab against apps/worker/src/study-room.ts and apps/worker/src/validation.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Room settings persist in durable storage; participants are cleared on boot.

### COL-1230 Room message order and duplicates

- **Parent / sub-features:** parent COL-010, children COL-1230.1 to COL-1230.2
- **What it does:** Keeps chat in order and free of repeats.
- **Rules and edge cases:**
  1. Each message has a client id and a server sequence number.
  2. Order is by server sequence.
  3. A repeated client id from the same member is dropped.
  4. The client shows its own message at once as pending.
  5. A pending message that the server never confirms in 10 seconds is marked failed (proposal).
  6. A test asserts that a repeated client id is dropped.
- **Data:** none; room state only.
- **API and events:** room message field `cid` and `seq`.
- **UI:** a pending mark.
- **Repo placement:** `apps/worker/src/study-room.ts`
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Order by seq.
  - [ ] No repeats.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] study-room.ts broadcasts chat with an id of the form msg-time-random and a sentAt time; no sequence number, client id or resume exists.
- **Arabic and RTL:** Message direction does not affect order.

### COL-1231 Reconnect backoff

- **Parent / sub-features:** parent COL-1230, children COL-1231.1 to COL-1231.2
- **What it does:** Spaces reconnect tries.
- **Rules and edge cases:**
  1. A dropped socket retries after 1 second, then doubles to at most 30 seconds (proposal).
  2. Jitter of up to 25 percent is added (proposal).
  3. A hidden tab retries at most every 60 seconds.
  4. A close with a policy error code stops retries.
  5. The member sees a reconnecting note after 3 seconds.
  6. A test asserts that a policy close stops retries.
- **Data:** none.
- **API and events:** close codes `policy`, `room_full`, `token_used`.
- **UI:** a reconnecting note.
- **Repo placement:** `apps/web/src/study-room/reconnect.ts` (new)
- **Dependencies:** COL-1230
- **Acceptance:**
  - [ ] Cap holds.
  - [ ] Policy stops.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No client backoff exists.
- **Arabic and RTL:** Note text is translated.

### COL-1232 Catch up after reconnect

- **Parent / sub-features:** parent COL-1230, children COL-1232.1 to COL-1232.2
- **What it does:** Fills the gap after a drop.
- **Rules and edge cases:**
  1. The client sends its last seen sequence on reconnect.
  2. The server replays up to 200 messages after it (proposal).
  3. If the gap is larger, the client sees a gap marker and the newest 200.
  4. The server keeps the last 200 messages per room in memory only (proposal).
  5. A room that ended keeps nothing.
  6. A test asserts the 200 message replay cap.
- **Data:** none.
- **API and events:** room message `resume`.
- **UI:** a gap marker.
- **Repo placement:** `apps/worker/src/study-room.ts`
- **Dependencies:** COL-1230
- **Acceptance:**
  - [ ] Replay works.
  - [ ] Gap marked.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No resume exists.
- **Arabic and RTL:** Marker text is translated.

### COL-1233 Heartbeat and idle close

- **Parent / sub-features:** parent COL-1230, children COL-1233.1 to COL-1233.2
- **What it does:** Detects dead connections.
- **Rules and edge cases:**
  1. The client sends a ping every 25 seconds (proposal).
  2. The server closes a socket silent for 75 seconds.
  3. A pong is the server's reply.
  4. Pings carry no data.
  5. Pings stop when the tab is hidden for over 5 minutes.
  6. A test asserts the 75 second close.
- **Data:** none.
- **API and events:** room messages `ping` and `pong`.
- **UI:** none.
- **Repo placement:** `apps/worker/src/study-room.ts`
- **Dependencies:** COL-1230
- **Acceptance:**
  - [ ] Dead closed.
  - [ ] Pings small.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] The server answers a `ping` message with `pong` in study-room.ts; the 25 second client ping and the 75 second idle close do not exist.
- **Arabic and RTL:** None.

### COL-1234 Room message size and rate

- **Parent / sub-features:** parent COL-1230, children COL-1234.1 to COL-1234.2
- **What it does:** Bounds chat.
- **Rules and edge cases:**
  1. A frame holds at most 4,096 characters, WS_MAX_MESSAGE_CHARS in apps/worker/src/validation.ts, and the server keeps at most 500 characters of chat text (see COL-1300).
  2. A member sends at most 5 messages per 5 seconds (proposal).
  3. Over the rate returns a retry time.
  4. Control messages such as ping do not count.
  5. Over size is refused before relay.
  6. A test asserts that ping does not count.
- **Data:** none.
- **API and events:** error code `msg_rate_limited`.
- **UI:** a retry note.
- **Repo placement:** `apps/worker/src/validation.ts`
- **Dependencies:** COL-1230
- **Acceptance:**
  - [ ] Limits hold.
  - [ ] Control exempt.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] The size constant exists; no rate rule.
- **Arabic and RTL:** Lengths are JavaScript string lengths (UTF-16 units), so Arabic letters count as 1 and emoji as 2.

### COL-1235 Room recovery after a restart

- **Parent / sub-features:** parent COL-1230, children COL-1235.1 to COL-1235.2
- **What it does:** Handles a worker restart.
- **Rules and edge cases:**
  1. Room settings, title and timer persist in durable storage, so a restart keeps the room itself.
  2. The participant list is cleared on boot, so clients see a reconnect and rejoin with the same token if it is still valid.
  3. Invite tokens issued before the restart stay valid until their end.
  4. Used token ids persist in durable storage, up to MAX_REMEMBERED_JTIS (1,000).
  5. A used token id stays refused for replay until the store is full.
  6. A test asserts that a used token is still refused after a restart.
- **Data:** none.
- **API and events:** close code `room_restarted`.
- **UI:** a reconnecting note.
- **Repo placement:** `apps/worker/src/study-room.ts`
- **Dependencies:** COL-1230
- **Acceptance:**
  - [ ] Rejoin note shown.
  - [ ] Used token refused after restart.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] study-room.ts persists the room under the room key, clears participants on boot and stores used token ids under jtis; the client rejoin note is not built.
- **Arabic and RTL:** Note text is translated.
