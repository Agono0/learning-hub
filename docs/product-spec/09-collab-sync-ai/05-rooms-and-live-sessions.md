# 09.05 Live rooms and collaboration reuse

**Status:** reachable - `apps/web/app/collaborative/page.tsx` exists and the import graph reaches it; `packages/core/tests/identity-crypto.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against `apps/worker/src/study-room.ts`, `apps/worker/src/validation.ts` (`ROOM_MAX_PARTICIPANTS = 50`, `WS_MAX_MESSAGE_CHARS = 4096`), `apps/worker/src/signed-request.ts`, `packages/core/src/identity-crypto.ts` (`JOIN_ASSERTION_MAX_TTL_MS`) and `packages/core/src/online/index.ts` (`filterContentSafety`). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A room today is one Durable Object per code, a WebSocket per participant, a shared pomodoro timer, a presence list and room chat. Identity is a device key plus a single-use join assertion. What follows reuses that machinery for collaboration sessions and closes the gaps a study room shows once more than two people use it.

### COL-080 Room lifecycle and ownership

- **Parent / sub-features:** parent COL-000 (collaboration epic), children COL-080.1 to COL-080.4
- **What it does:** Defines how a room starts, who owns it, when it ends, and what happens to its state afterwards, so a room is a bounded session and not an object that leaks.
- **Rules and edge cases:**
  1. Creating a room issues a code from the existing six-character alphabet and stores the creator as owner. The code is the only join credential for a public room.
  2. A room with no connected participant for 30 minutes (proposal) is closed and its Durable Object storage cleared except a summary record. Closing is idempotent.
  3. Closing a room while a participant's socket is open sends a `room-closed` message with the reason, then closes the socket with code 4000 and a reason string. The client must show the reason, not a generic disconnect.
  4. The owner leaving does not close the room while another participant remains. Ownership passes to the earliest-joined remaining participant and the change is announced in the presence list.
  5. A room code is never reused for a different room within 24 hours, so a stale link cannot land a learner in a stranger's session.
  6. Deleting the room owner's account closes every room they own and notifies participants with the same `room-closed` path.
  7. The summary record keeps start time, end time, participant count, total focused minutes per participant and the room title. It holds no chat text.
  8. A room created from a course or deck records the source id in the summary so the session can be found from that content later.
  9. Room creation is rate limited per device: 10 per hour (proposal), refused with `429` and a retry-after header.
  10. The room never outlives its Durable Object alarm: the alarm that closes an idle room is set on every join and cleared on close.
- **Data:** new table `room_sessions` (id, code, owner_handle, title, source_kind, source_id, started_at, ended_at, close_reason, participant_count). Existing room state stays in Durable Object storage.
- **API and events:** `POST /api/rooms` (create), `POST /api/rooms/:code/close`, WS message `room-closed`, event `room.closed` on the local event bus.
- **UI:** room header shows code, owner and a close button for the owner; a closed room page shows the close reason and a "start a new room" action.
- **Repo placement:** `apps/worker/src/study-room.ts` (extend), `apps/web/src/server/handlers/rooms/` (new), `packages/db/src/schema.ts` (`room_sessions` new).
- **Dependencies:** COL-081 (join), COL-082 (capacity), PGS-021 (permissions), HIS-030 (sync status surface for the summary record).
- **Acceptance:**
  - [ ] Idle close fires at the stated window and leaves exactly one summary row.
  - [ ] Owner handover is announced and visible in presence on both clients.
  - [ ] Code reuse inside 24 hours is refused with a typed error.
  - [ ] Close is idempotent: a second call returns `already-closed`.
- **Test plan:** unit tests for handover and code reservation; Durable Object test with two sockets and one close; manual test of the closed-room page in both locales.
- **Sources:** `../research/excalidraw-collab-inventory-06.md` (session and room behavior described, internals not documented). Ideas only.
- **Baseline:** [~] A Durable Object room with a code and a timer exists. No close path, no owner handover, no summary record, no rate limit.
- **Arabic and RTL:** Room title and close reason are user text and follow `dir="auto"`. The code is Latin and never mirrored. Participant counts use Arabic-Indic digits in `ar` locale per the numerals rule in area 02.

### COL-081 Join path and assertion reuse

- **Parent / sub-features:** parent COL-080, children COL-081.1 to COL-081.4
- **What it does:** States exactly what a client must present to enter a room and how a rejoin differs from a first join, so a leaked link, a replayed assertion and a reconnect are three distinguishable cases.
- **Rules and edge cases:**
  1. A first join presents a join assertion signed by the device key, bound to the room code and to the worker host, with a lifetime of at most `JOIN_ASSERTION_MAX_TTL_MS` (5 minutes).
  2. The room remembers consumed assertion ids (jti) and refuses a second use with `assertion-reused`. The remembered set is capped at 1000 entries per room; when full, new joins are refused with `room-join-saturated` rather than evicting old ids, because eviction reopens replay.
  3. A reconnect within the same socket lifetime presents the participant token issued at join, not a new assertion, so a network drop does not consume an assertion.
  4. An assertion for a different code, a different host, or an expired timestamp fails with a distinct error code each, so the client can say which one it is.
  5. A room set to invite-only refuses a bare code join even with a valid assertion and answers `invite-required`; the invite is checked in the same transaction that consumes the assertion.
  6. Join attempts per code are limited to 30 per minute across all devices (proposal); beyond that the room answers `429` without consuming an assertion.
  7. The server never logs the assertion body. It logs the jti, the outcome and the device key fingerprint.
  8. A participant who joins twice from two tabs gets two participant ids and appears twice in presence until one socket closes. The UI must label both with the device name so the learner can tell them apart.
  9. Joining a room that closed between page load and socket open answers `room-closed` with the close reason.
  10. Clock skew beyond the assertion lifetime fails closed; the client shows "device clock is wrong" rather than a generic rejection.
- **Data:** no new table. Consumed jtis live in Durable Object storage with the room; the cap is a constant beside `MAX_REMEMBERED_JTIS`.
- **API and events:** WS join message with `{code, assertion, displayName}`; error frames `assertion-reused`, `room-join-saturated`, `invite-required`, `room-closed`, `clock-skew`.
- **UI:** join screen maps each error to one sentence with a next action; saturation offers "try again in a minute".
- **Repo placement:** `apps/worker/src/study-room.ts`, `apps/worker/src/signed-request.ts`, `packages/core/src/identity-crypto.ts` (unchanged), client in `apps/web/app/collaborative/page.tsx`.
- **Dependencies:** COL-080, PGS-021 (invite check), identity crypto module.
- **Acceptance:**
  - [ ] Replay of a consumed assertion is refused and logged with the jti.
  - [ ] Reconnect after a socket drop does not consume a second assertion.
  - [ ] Each error code has a test asserting the exact code string.
  - [ ] Saturation refuses rather than evicts, proven by a test at cap plus one.
- **Test plan:** unit tests for verification outcomes; integration test with a real Durable Object and two sockets; manual clock-skew test by moving the device clock forward.
- **Sources:** none external. Behavior is fixed by the repo's own crypto module and this entry.
- **Baseline:** [x] Join assertions, TTL and host binding exist. [x] Jti memory exists with a 1000 cap. [ ] No typed error surface, no per-code rate limit, no invite gate, no clock-skew message.
- **Arabic and RTL:** Display names are user text, `dir="auto"`. Error sentences are localized; the codes themselves stay Latin in logs and are not shown to learners.

### COL-082 Capacity and a full room

- **Parent / sub-features:** parent COL-080, children COL-082.1 to COL-082.3
- **What it does:** Fixes what happens at 50 participants and how a room behaves when it is nearly full, so capacity is a stated number with a stated refusal.
- **Rules and edge cases:**
  1. The cap is `ROOM_MAX_PARTICIPANTS` (50) concurrent sockets per room. A 51st join is refused with `room-full` and the current count in the message.
  2. Disconnected sockets that have not yet been reaped do not count against the cap once their heartbeat is older than 60 seconds (proposal), so a flapping network does not lock the room.
  3. The refusal is a typed frame, not a socket close without a reason, so the client can offer "join the waitlist" or "watch only".
  4. Watch-only mode (proposal) admits a viewer who receives timer and presence but sends no chat and no cursor. Viewers are capped separately at 200 and are counted in the room header.
  5. A room at 45 participants shows a notice to the owner with the count and the cap, so the owner is not surprised by refusals.
  6. The cap is per room, not per user: one device can be in two rooms at once, and each membership counts in its own room.
  7. A cap change is a constant change with a migration note, never a runtime setting, so two rooms cannot disagree about capacity.
  8. Tests assert the exact refusal at cap plus one and that the 50th join succeeds.
- **Data:** no new table. Counts derive from live sockets in the Durable Object.
- **API and events:** `room-full` error frame with `{count, cap}`; header field `participants` and `viewers`.
- **UI:** join screen shows "room is full (50 of 50)" with a retry and a watch-only action when enabled.
- **Repo placement:** `apps/worker/src/validation.ts` (cap constant), `apps/worker/src/study-room.ts` (enforcement).
- **Dependencies:** COL-080, COL-081.
- **Acceptance:**
  - [ ] 50 joins succeed, the 51st is refused with `room-full`.
  - [ ] A stale socket older than the reap window does not block a new join.
  - [ ] Viewer cap is enforced separately and counted in the header.
- **Test plan:** Durable Object test opening 51 sockets; unit test for the reap window with a fake clock.
- **Sources:** none external. The number is the repo constant, not an industry claim.
- **Baseline:** [x] `ROOM_MAX_PARTICIPANTS = 50` is defined and enforced at join. [ ] No viewer tier, no near-full notice, no reap window rule stated.
- **Arabic and RTL:** Counts render as `50 من 50` in `ar` with Arabic-Indic digits. The parenthetical count stays LTR-wrapped in an RTL sentence.

### COL-083 Presence list semantics

- **Parent / sub-features:** parent COL-080, children COL-083.1 to COL-083.4
- **What it does:** Makes the participant list mean one thing: who can act right now, in what state, ordered by a rule a reviewer can check.
- **Rules and edge cases:**
  1. Each participant has one state: `active`, `idle` (no input for 5 minutes), `away` (tab hidden), `offline` (socket gone, grace 60 seconds), `watching`.
  2. Order is: owner first, then speakers by join time, then viewers by join time. Ties break on participant id so two clients show the same order.
  3. A state change is broadcast within 2 seconds (proposal) of the event; the client must not derive state locally from its own timers alone.
  4. The list is authoritative from the room, not from peers. A peer message that claims a state is ignored unless it comes from the room.
  5. Presence never carries what a participant is typing. Typing indicators are a separate, opt-out signal per room.
  6. A participant in `offline` still occupies a slot until the grace window ends, and the list marks them with a dimmed name and the last-seen time.
  7. The count in the header equals the number of rows in the list, always, including viewers when shown.
  8. An empty list is shown as "you are the only one here" and never as a spinner.
  9. Leaving removes the row immediately for the leaver and within the broadcast window for everyone else.
  10. The list is capped at the room cap, so a rendering path never has to page it.
- **Data:** no new table. State lives with the socket in the Durable Object.
- **API and events:** `presence` frame with the full list on join and deltas after; `presence-delta` with `{id, state, lastSeenAt}`.
- **UI:** participant strip in the room header, expandable to a list; dimmed names for offline.
- **Repo placement:** `apps/worker/src/study-room.ts`, `packages/core/src/online/index.ts` (`StudyRoomParticipant` type extension marked `new`).
- **Dependencies:** COL-080, COL-082, COL-105 (offline indicator wording, area 12 boundary).
- **Acceptance:**
  - [ ] Two clients show the same order for the same room.
  - [ ] A hidden tab becomes `away` within the broadcast window.
  - [ ] Header count equals list length in every test fixture.
- **Test plan:** two-socket integration test comparing serialized lists; unit test for the ordering comparator with ties.
- **Sources:** `../research/excalidraw-collab-inventory-06.md` (presence described at behavior level). Ideas only.
- **Baseline:** [~] A presence list exists in the room with participant ids and names. [ ] No states beyond connected, no ordering rule, no offline grace, no viewer state.
- **Arabic and RTL:** Names follow `dir="auto"`. The strip order is logical, not visual, so an RTL layout does not reverse who is owner. Last-seen times use localized relative strings.

### COL-084 Shared timer authority

- **Parent / sub-features:** parent COL-080, children COL-084.1 to COL-084.4
- **What it does:** States who owns the pomodoro clock in a shared room and how a late joiner, a drifting device and a paused room all agree on the remaining time.
- **Rules and edge cases:**
  1. The room owns the timer. Clients render from `timerExpiresAt` and the mode, and never run an authoritative countdown of their own.
  2. Any participant may start, pause or skip, and the resulting state is broadcast with the id of who did it so the UI can say "Ali paused the timer".
  3. A late joiner receives the current state in the join payload and must not animate a countdown from a locally guessed start time.
  4. Drift beyond 2 seconds between a client's rendered remaining time and the room's expiry is corrected by a re-sync message, not by restarting the timer.
  5. A pause stores remaining milliseconds, not an expiry, so pausing across a device sleep does not silently consume the break.
  6. A room whose owner is offline keeps running; the timer is not owned by a person.
  7. When the timer crosses a phase boundary the room announces it once; a client that missed the announcement catches up from the next state message rather than from a local phase guess.
  8. Custom durations are per room and are validated: work 1 to 180 minutes, break 1 to 60 minutes (proposal), integers only.
  9. The timer survives a Durable Object restart through stored state; a restart mid-phase resumes with the stored expiry and the room announces "timer restored".
  10. Leaving a room does not stop its timer for others, and rejoining shows the current state.
- **Data:** timer fields already exist in `StudyRoomState`; add `lastChangedBy` and `pausedRemainingMs`.
- **API and events:** `timer` frame with `{mode, workMinutes, breakMinutes, isBreak, expiresAt, pausedRemainingMs, changedBy}`; `timer-restored` announcement.
- **UI:** one timer control row; the actor's name appears in a toast when someone else changes it.
- **Repo placement:** `apps/worker/src/study-room.ts`, `packages/core/src/online/index.ts` (state type).
- **Dependencies:** COL-080, COL-083.
- **Acceptance:**
  - [ ] A late joiner's rendered remaining time matches the room within 2 seconds.
  - [ ] Pause across a 10 minute sleep resumes with the stored remaining time.
  - [ ] Duration validation rejects 0, 181 and 12.5 with distinct messages.
- **Test plan:** Durable Object test with three sockets and a forced restart; unit tests for duration validation.
- **Sources:** none external. The behavior is fixed by this entry.
- **Baseline:** [x] Room timer with pomodoro work and break minutes, `isBreak` and `timerExpiresAt` exists. [ ] No `changedBy`, no paused remaining, no restore announcement, no validation ranges.
- **Arabic and RTL:** Remaining time renders as `25:00` with Western digits even in `ar`, because it is a clock readout, and the numerals rule for clocks allows this; the surrounding label is Arabic. Countdown direction is unaffected by direction.

### COL-085 Room chat limits and content filter

- **Parent / sub-features:** parent COL-080, children COL-085.1 to COL-085.4
- **What it does:** States the message size limit, what the content filter does and does not do, and how a blocked message is reported to its author.
- **Rules and edge cases:**
  1. A chat message is at most `WS_MAX_MESSAGE_CHARS` (4096) characters. A longer message is refused with `message-too-long` and the limit in the error.
  2. Length is counted in code points, not UTF-16 units, so an emoji or an Arabic ligature is one character.
  3. The room applies `filterContentSafety`, which masks blocked words with `***` and reports `isClean: false`. Masking is applied before broadcast; the stored and broadcast text is the masked text.
  4. The author is told their message was masked, once, in the room, with the words that were masked, so the masking is not silent.
  5. The filter is a word list, not a moderation decision. It must not block, mute or remove a participant, and the entry that would add moderation is a separate entry with its own rules.
  6. Masking is per word boundary and case-insensitive as implemented; a word inside a longer word is not masked. Arabic and other non-space-delimited scripts are not covered by the word-boundary approach, and the UI must not claim the filter works for them.
  7. A message that is only masked characters is still sent, because dropping it silently would look like a failed send.
  8. Message ordering is the room's sequence number, not client time, so two devices agree on order.
  9. History on join is the last 100 messages (proposal), masked as broadcast. Older messages are not fetched into the socket; the room has no paging protocol.
  10. Chat text is not written to the local database and not synced. A closed room loses its chat by design, and the UI says so before the room closes.
- **Data:** no new table. Chat lives in the Durable Object's memory with the room.
- **API and events:** `chat` frame in, `chat` frame out with `{seq, participantId, text, masked}`; error `message-too-long`.
- **UI:** input with a live character counter past 3800; a small "some words were masked" note under the author's own message.
- **Repo placement:** `apps/worker/src/study-room.ts`, `packages/core/src/online/index.ts` (`filterContentSafety`, `BLOCKED_WORDS`).
- **Dependencies:** COL-080, COL-083.
- **Acceptance:**
  - [ ] A 4097 code point message is refused; 4096 is accepted.
  - [ ] A masked message is broadcast masked and the author sees the mask notice exactly once.
  - [ ] Ordering is by room sequence under two concurrent senders.
- **Test plan:** unit tests for length counting with emoji and Arabic; two-sender ordering test; manual check of the mask notice.
- **Sources:** none external. `filterContentSafety` is the repo's own function and its limits are stated here.
- **Baseline:** [x] `WS_MAX_MESSAGE_CHARS` and `filterContentSafety` exist and are applied in the room. [ ] No code point counting, no author notice, no documented limits, no stated retention.
- **Arabic and RTL:** Arabic messages follow `dir="auto"` per message bubble. The filter's non-coverage of Arabic is stated in the UI note in both locales, not only in docs. Mixed Arabic and Latin in one message renders per the bidi rules in area 02.

### COL-086 Reconnect and resume

- **Parent / sub-features:** parent COL-080, children COL-086.1 to COL-086.3
- **What it does:** Defines what a client does after a dropped socket, so a reconnect restores state without duplicating the participant or replaying chat.
- **Rules and edge cases:**
  1. On drop the client reconnects with backoff: 1, 2, 4, 8, 16, 30, 30 seconds, capped at 30, jittered by up to 500 ms.
  2. The reconnect presents the participant token; the room restores the same participant id and marks the row `active` again.
  3. If the token is expired, the client performs a fresh join with a new assertion and the room issues a new participant id; the UI must not show the old name twice.
  4. Chat missed during the drop is delivered as the last 20 messages since the participant's last seen sequence (proposal), marked as backlog.
  5. Timer and presence are re-sent in full on reconnect, not as deltas.
  6. A reconnect attempt to a closed room stops retrying and shows the close reason.
  7. Three consecutive failures show "cannot reach the room" with a manual retry, and stop the automatic loop until the user acts.
  8. Reconnect never re-sends the participant's own queued chat messages automatically, because a duplicate send is worse than a lost one; the UI keeps them as unsent drafts.
- **Data:** no new table. `lastSeenSeq` is kept in client memory per room.
- **API and events:** join with `{token, lastSeenSeq}`; frames `backlog`, `presence`, `timer` on resume.
- **UI:** reconnect banner with attempt count; unsent drafts kept in the composer.
- **Repo placement:** `apps/worker/src/study-room.ts`, client in `apps/web/app/collaborative/page.tsx`.
- **Dependencies:** COL-081, COL-083, COL-084.
- **Acceptance:**
  - [ ] A drop and reconnect keeps the same participant id and one presence row.
  - [ ] Backlog contains only messages after `lastSeenSeq`.
  - [ ] A closed room stops retrying after the first attempt.
- **Test plan:** integration test killing a socket mid-session; unit test for backoff schedule with a fake timer.
- **Sources:** none external.
- **Baseline:** [~] Sockets reconnect at the browser level and the room re-registers a participant. [ ] No backoff schedule, no backlog, no token-based resume, no draft preservation.
- **Arabic and RTL:** Backlog messages keep their original direction per bubble. The reconnect banner is a single localized sentence; the attempt count uses locale digits.

### COL-087 Moderation inside a room

- **Parent / sub-features:** parent COL-080, children COL-087.1 to COL-087.4
- **What it does:** Gives the room owner a narrow, stated set of moderation actions and refuses everything else, so moderation is not an open-ended power.
- **Rules and edge cases:**
  1. The owner has exactly three actions: mute a participant's chat for the room, remove a participant, and lock the room so no new joins are accepted.
  2. Mute is per room and ends when the room closes. There is no cross-room mute and no account-level penalty.
  3. Removal closes the socket with code 4003 and a reason, and the removed participant cannot rejoin that room for its lifetime. The block is on the participant's device key, not on the person.
  4. Locking a room refuses new joins with `room-locked` while existing participants continue; unlocking is the same action toggled.
  5. Every action is broadcast to the room as a notice naming the actor and the target, so moderation is visible, not silent.
  6. The owner cannot mute or remove themselves. Attempting it answers `cannot-target-owner` rather than silently doing nothing.
  7. Actions are rate limited to 10 per minute per room (proposal) to stop a runaway client from spamming notices.
  8. There is no kick-ban list, no IP ban, no report queue and no review workflow in this entry. A room is bounded and disposable, and those tools belong to a different system.
  9. Moderation notices are not stored after the room closes.
  10. A participant who was removed sees the reason and a way to start their own room.
- **Data:** no new table. Mute list, removal list and lock flag live with the room.
- **API and events:** owner frames `mute`, `unmute`, `remove`, `lock`, `unlock`; broadcast `moderation` with `{action, actorId, targetId, at}`.
- **UI:** owner sees a per-row menu with the three actions and a confirmation for removal; others see the notice.
- **Repo placement:** `apps/worker/src/study-room.ts`, `packages/core/src/online/index.ts` (room state type).
- **Dependencies:** COL-080, COL-085, PGS-021 (owner authority).
- **Acceptance:**
  - [ ] Muted participant's chat frames are refused with `muted` and no broadcast occurs.
  - [ ] Removed participant's reconnect is refused for the room's lifetime.
  - [ ] Owner self-target answers `cannot-target-owner`.
- **Test plan:** three-socket integration test covering each action; unit test for the rate limit.
- **Sources:** none external. Scope is deliberately narrower than a moderation system.
- **Baseline:** [ ] No moderation actions exist in the room. The owner is not distinguished beyond being the creator.
- **Arabic and RTL:** Notices name people and follow `dir="auto"`. Action labels are localized verbs; the owner menu opens on the logical end side of the row so it appears at the inline-start in RTL.

### COL-088 Room summary into study records

- **Parent / sub-features:** parent COL-080, children COL-088.1 to COL-088.3
- **What it does:** Turns a finished room into one local record the learner owns: focused minutes, who was there, and a link back to the source content, with no chat text.
- **Rules and edge cases:**
  1. On close the room writes one summary row with per-participant focused minutes computed from `active` and `idle` time, not from wall-clock membership.
  2. Focused minutes are rounded to the nearest minute per participant and never exceed the session duration.
  3. The summary records the source content id when the room was started from a deck or course, so the deck page can show "3 sessions, 74 focused minutes".
  4. The summary is written on the local device of each participant from their own view of the session, because the server summary is not a learner record.
  5. Chat text, participant device names beyond the display name shown in the room, and IP addresses are not stored.
  6. A participant who joined but stayed `idle` the whole time gets a row with 0 focused minutes and is still counted in the participant count.
  7. A session shorter than 1 minute writes no summary and no stats entry, to keep accidental clicks out of the record.
  8. Summaries sync under the area 12 rules like any other local row; they are not a separate sync channel.
  9. Deleting a summary does not touch the deck or course it points at, and deleting the deck keeps the summary with a dangling source id shown as "source deleted".
  10. The stats view may aggregate summaries but never invents a session that has no summary row.
- **Data:** new table `room_session_summaries` (id, code, started_at, ended_at, focused_minutes, participant_count, source_kind, source_id, created_at).
- **API and events:** written locally on `room-closed`; event `room.summary-recorded`.
- **UI:** a small card on the room close screen with the numbers and a link to the source; the stats view shows the sessions list.
- **Repo placement:** `packages/db/src/schema.ts` (new table), `packages/core/src/online/index.ts` (summary builder marked `new`), `apps/web/src/hub/` client writer.
- **Dependencies:** COL-080, COL-083, HIS-030 (sync), area 12 trash rules for deletion.
- **Acceptance:**
  - [ ] Focused minutes never exceed session duration in a fixture with long idle periods.
  - [ ] A 40 second session writes nothing.
  - [ ] Deleting the source content leaves the summary readable with a deleted-source label.
- **Test plan:** unit tests for the minute computation with idle gaps; manual end-to-end room close writing a summary.
- **Sources:** none external.
- **Baseline:** [ ] No session summary is written anywhere. Room state is discarded when the object clears.
- **Arabic and RTL:** Minute counts use locale digits; the card label reads `74 دقيقة تركيز` in `ar`. Source titles follow `dir="auto"`.

### COL-089 Reuse of rooms for collaboration sessions

- **Parent / sub-features:** parent COL-080, children COL-089.1 to COL-089.3
- **What it does:** States which parts of a page collaboration session ride on the room transport and which do not, so the two systems are not silently merged.
- **Rules and edge cases:**
  1. A collaboration session reuses the room for membership, presence, join assertions and transport. It does not reuse room chat as comment threads.
  2. Comments and cursor positions on a page travel on the collaboration channel defined in COL-020 and COL-002, not as room chat frames, so they persist and sync under area 12 rules.
  3. A room may host at most one collaboration document at a time. Joining a second document in the same room answers `document-busy` rather than multiplexing.
  4. The document id is part of the room summary, so the session can be reopened from history.
  5. Permission to edit the document is checked by the permissions layer at join and on every write; room membership alone grants view.
  6. A participant without edit permission is admitted as a viewer and is labelled that way in presence.
  7. Ending the room ends the collaboration session and flushes pending operations to local storage before the socket closes.
  8. Room capacity applies to the document session too: 50 editors plus 200 viewers, not 250 editors.
  9. The document's own merge model is the one chosen in COL-001; the room does not order document operations.
  10. Nothing in this entry changes the study room path for learners who never open a document: the timer, chat and presence behave exactly as COL-084 and COL-085 state.
- **Data:** `room_sessions.source_kind` gains `document`; document id stored alongside.
- **API and events:** join payload field `documentId`; error `document-busy`; flush event `document.flushed`.
- **UI:** room header shows the document name when present and a "view only" tag for viewers.
- **Repo placement:** `apps/worker/src/study-room.ts` (document binding), `packages/core/src/collaborative/` (transport adapter marked `new`).
- **Dependencies:** COL-001 (merge model), COL-002 (presence), COL-020 (comments), PGS-021 (permissions), HIS-030 (sync).
- **Acceptance:**
  - [ ] A viewer cannot write, proven by a refused write frame.
  - [ ] A second document in one room is refused with `document-busy`.
  - [ ] Closing the room flushes pending operations and the document reopens with them applied.
- **Test plan:** integration test with one editor and one viewer socket; manual close with an in-flight operation.
- **Sources:** none external.
- **Baseline:** [ ] Rooms host no document. The `collaborative` core module is a discourse engine, not an editor transport.
- **Arabic and RTL:** Document names and participant labels follow `dir="auto"`. The viewer tag sits at the logical end of the row and does not mirror the name.
