# 09.127 Room chat text rules

Repo facts checked at commit 37105ab by reading apps/worker/src/study-room.ts (chat, join, webSocketMessage). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Chat text is cut to 500 characters by the server.

### COL-1300 Chat text cut at 500 characters

- **Parent / sub-features:** parent COL-010, children COL-1300.1 to COL-1300.2
- **What it does:** States the real limit on room chat text.
- **Rules and edge cases:**
  1. A frame over WS_MAX_MESSAGE_CHARS (4,096) is dropped with no reply.
  2. A chat text longer than 500 characters is cut to 500 by the server, with no error.
  3. The client shows a counter at 500 so the cut never surprises the sender.
  4. The counter uses string length, so a surrogate pair counts as 2.
  5. A non string frame is dropped.
  6. A test asserts that a 600 character chat arrives as 500.
- **Data:** none.
- **API and events:** existing `chat` message.
- **UI:** a character counter.
- **Repo placement:** `apps/worker/src/study-room.ts`
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Cut at 500.
  - [ ] Counter shown.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] study-room.ts slices chat content to 500 and drops oversize frames; no counter exists.
- **Arabic and RTL:** Counter digits follow the locale.

### COL-1301 Chat safety filter result

- **Parent / sub-features:** parent COL-1300, children COL-1301.1 to COL-1301.2
- **What it does:** States what the sender sees when the filter changes text.
- **Rules and edge cases:**
  1. The server runs filterContentSafety on the 500 character slice and broadcasts the clean text.
  2. The sender sees the clean text like everyone else, so a change is visible.
  3. The sender gets no notice that text was changed (proposal: add a small mark).
  4. The alias of a verified participant also passes the filter.
  5. An empty clean text is still broadcast as empty content.
  6. A test asserts that an empty clean text is not shown as a blank bubble.
- **Data:** none.
- **API and events:** existing `chat` message.
- **UI:** a changed mark.
- **Repo placement:** `apps/worker/src/study-room.ts`
- **Dependencies:** COL-1300
- **Acceptance:**
  - [ ] Clean text sent.
  - [ ] No blank bubble.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] study-room.ts filters and broadcasts; it does not say that text changed and does not hide empty content.
- **Arabic and RTL:** Filter covers Arabic text.

### COL-1302 Verified mark on messages

- **Parent / sub-features:** parent COL-1300, children COL-1302.1 to COL-1302.2
- **What it does:** Shows senderVerified on chat.
- **Rules and edge cases:**
  1. Each chat message carries senderVerified, true only when the participant joined with a verified assertion.
  2. The client shows the mark for true only.
  3. Anonymous senders show no mark and no warning color.
  4. The mark has a text label for screen readers.
  5. The mark never changes when the sender changes alias.
  6. A test asserts that anonymous messages show no mark.
- **Data:** none.
- **API and events:** field `senderVerified`.
- **UI:** a check mark with a label.
- **Repo placement:** `apps/worker/src/study-room.ts`
- **Dependencies:** COL-1300
- **Acceptance:**
  - [ ] Mark right.
  - [ ] Label present.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] The message carries senderVerified; no mark is built.
- **Arabic and RTL:** The mark sits on the logical end of the name.

### COL-1303 Chat message id

- **Parent / sub-features:** parent COL-1300, children COL-1303.1 to COL-1303.2
- **What it does:** Specifies the id the server gives each message.
- **Rules and edge cases:**
  1. The id is msg- plus the millisecond time plus 4 random base 36 characters.
  2. Two messages in one millisecond differ by the random part, with a small chance of a clash.
  3. The client dedupes by id and keeps the first.
  4. Ordering uses arrival order, not the id.
  5. The id is not a secret and not an authority.
  6. A test asserts that a repeated id is shown once.
- **Data:** none.
- **API and events:** field `id`.
- **UI:** none.
- **Repo placement:** `apps/worker/src/study-room.ts`
- **Dependencies:** COL-1300
- **Acceptance:**
  - [ ] Dedupe works.
  - [ ] Arrival order kept.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] study-room.ts builds the id; no client dedupe exists.
- **Arabic and RTL:** None.

### COL-1304 Chat from a socket that has not joined

- **Parent / sub-features:** parent COL-1300, children COL-1304.1 to COL-1304.2
- **What it does:** Defines silence for unjoined sockets.
- **Rules and edge cases:**
  1. A `chat` message from a socket with no participant is ignored with no reply.
  2. The client disables the chat box until its join is accepted.
  3. A refused join closes the socket, so the box stays disabled.
  4. The server never creates a participant from a chat message.
  5. A closed socket removes its participant and broadcasts the state.
  6. A test asserts that unjoined chat is not broadcast.
- **Data:** none.
- **API and events:** none.
- **UI:** a disabled chat box.
- **Repo placement:** `apps/worker/src/study-room.ts`
- **Dependencies:** COL-1300
- **Acceptance:**
  - [ ] No broadcast.
  - [ ] Box disabled.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] study-room.ts ignores it; no disabled state exists in the client.
- **Arabic and RTL:** The disabled hint is translated.

### COL-1305 Malformed frames

- **Parent / sub-features:** parent COL-1300, children COL-1305.1 to COL-1305.2
- **What it does:** Defines what happens to bad frames.
- **Rules and edge cases:**
  1. A frame that is not valid JSON is ignored with no reply.
  2. An unknown `type` is ignored.
  3. A join with an invalid participant body is ignored, not refused.
  4. The client treats missing state after 10 seconds as a failed join (proposal).
  5. The server never closes a socket for a malformed frame.
  6. A test asserts that bad JSON does not close the socket.
- **Data:** none.
- **API and events:** none.
- **UI:** a join timed out note.
- **Repo placement:** `apps/worker/src/study-room.ts`
- **Dependencies:** COL-1300
- **Acceptance:**
  - [ ] No close.
  - [ ] Timeout note shown.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] study-room.ts catches parse errors and ignores unknown types; the client timeout does not exist.
- **Arabic and RTL:** Note text is translated.
