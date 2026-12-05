# 21.13 Room capacity, host tools and what a room refuses

**Status:** reachable - `packages/core/src/groups/messages.ts` exists and the import graph reaches it; `packages/core/tests/groups-messages.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on SOC-301..308 and SOC-801..808. Grounded in `packages/core/src/online/index.ts`: room title `max(80)`, topic `max(80)`, alias `max(40)`, room message `content` `max(500)`, the timer modes `pomodoro` and `freeform` with 25 and 5 minute defaults, the `verified` flag, and `filterContentSafety`. The repo has no participant cap, no host role and no room record; each entry says which part is new and marks its numbers `proposal`. Nothing here ranks learners or charges money.

### SOC-1301 Room capacity, and the waiting state when a room is full

- **Parent / sub-features:** SOC-301, area 21 rooms. Children SOC-1304 (locking).
- **What it does:** A room states its capacity before anyone joins, and a person arriving at a full room waits in a stated position instead of being dropped.
- **Rules and edge cases:**
  - 1. Capacity is set per room with a default (`proposal`: 20 participants) and is shown on the join screen and in the room header.
  - 2. No capacity constant exists in `packages/core/src/online/index.ts` today; the limit is new and the number is a proposal, not a repo value.
  - 3. A join at capacity puts the person in a waiting state with their position, and the position is a count of people ahead, not a ranking.
  - 4. A freed seat is offered to the first waiting person for a stated window (`proposal`: 60 seconds), and the seat is released if the offer is not taken.
  - 5. The waiting person can leave the queue in one action and is not notified again for that room.
  - 6. A room at capacity refuses new participants without closing the room, and the refusal states the capacity and the queue.
  - 7. Capacity is not raised automatically; the host raises it and the change applies to new joins only.
  - 8. A waiting state survives a reconnect for the same person and does not lose their position.
- **Data:** `online_rooms.capacity` (`new` column), `room_queue` (`new`): room_id, participant_id, joined_queue_at, position.
- **API and events:** `POST /api/rooms/:id/join` returns joined or queued with the position. Events: `room.queued`, `room.seat.offered` (`new`).
- **UI:** join screen capacity line, queue state inside the room shell.
- **Repo placement:** `packages/core/src/online/capacity.ts` (`new`).
- **Dependencies:** SOC-301, SOC-303, SOC-803.
- **Acceptance:**
  - [ ] Capacity is stated before joining and in the room header.
  - [ ] A join at capacity returns a queue position.
  - [ ] An untaken seat offer releases the seat after the window.
  - [ ] A raised capacity applies to new joins only.
- **Test plan:** a fake clock test for the seat offer window; a test that a reconnect keeps the queue position; a test that capacity 1 behaves.
- **Sources:** our design; the room schema fields and the 25 and 5 minute timer defaults are read from `packages/core/src/online/index.ts`.
- **Baseline:** `[ ]` no capacity and no queue. `[x]` rooms exist with a title, topic and timer mode.
- **Arabic and RTL:** The capacity line and queue position mirror; the position is rendered as a sentence rather than a bare number.

### SOC-1302 Host and co-host: who may change a room while it is open

- **Parent / sub-features:** SOC-1301, SOC-301.
- **What it does:** A room has one host and up to two co-hosts, and the list of what they may change is fixed and visible.
- **Rules and edge cases:**
  - 1. The host is the person who created the room; host status is not transferable except by leaving, which hands it to the earliest co-host.
  - 2. A host may add up to two co-hosts from the participants; a third add is refused with the limit named.
  - 3. Host and co-host may: start, pause and extend the room timer, lock the room, mute a participant, remove a participant, and change the topic.
  - 4. Only the host may change capacity, add or remove a co-host, or end the room.
  - 5. Every host action is shown to the room as a short system line naming the action and the actor's alias, and the line is not removable.
  - 6. Host status ends when the room ends and grants nothing outside the room.
  - 7. A host who disconnects for longer than a stated window (`proposal`: 5 minutes) hands the room to a co-host rather than leaving it unmanaged.
  - 8. A participant cannot grant themselves host status, and a replayed host action from a non-host is refused.
- **Data:** `room_participants.role` (`new` column): `'host'`, `'cohost'`, `'participant'`.
- **API and events:** `POST /api/rooms/:id/host-actions` with an action name. Events: `room.host.changed`, `room.action` (`new`).
- **UI:** participant list with role markers, host control strip.
- **Repo placement:** `packages/core/src/online/host.ts` (`new`).
- **Dependencies:** SOC-1301, SOC-303.
- **Acceptance:**
  - [ ] Only the host may change capacity or end the room.
  - [ ] A third co-host is refused with the limit named.
  - [ ] Every host action produces a system line.
  - [ ] A replayed action from a non-host is refused.
- **Test plan:** a permission matrix test over host, co-host and participant; a test for the handover on disconnect; a replay test.
- **Sources:** our design; rooms and their timer modes are read from `packages/core/src/online/index.ts`, which has no role field today.
- **Baseline:** `[ ]` no host or co-host role in the room model.
- **Arabic and RTL:** Role markers use words in the interface language, not icons alone; the system lines mirror and keep aliases left-to-right.

### SOC-1303 Muting and removing a participant, and the notice they get

- **Parent / sub-features:** SOC-1302, SOC-505.
- **What it does:** A host can mute or remove someone from a room, and the person is told what happened in plain words without exposing who reported what.
- **Rules and edge cases:**
  - 1. Mute stops a participant's messages for the room session only; the participant stays in the room and sees that they are muted.
  - 2. Removal ends the session and the removed person's next join request is refused for that room, with the reason stated as "removed by the host".
  - 3. A removal does not follow the person to other rooms and does not touch their account.
  - 4. The host sees a short list of actions they have taken in the room, and the participant sees only their own state.
  - 5. A participant cannot mute or remove another participant, and the control is absent rather than disabled for them.
  - 6. A removed person can report the removal from the notice, and the report goes to the moderation queue with the room id.
  - 7. Messages a removed person sent before removal stay in the room and are not retracted.
  - 8. Repeated removals from the same host in a short window are counted and surfaced to moderation as a pattern, with no automatic penalty.
- **Data:** `room_actions` (`new`): room_id, actor_id, target_id, action (`'mute'`, `'remove'`), at, reason_code.
- **API and events:** `POST /api/rooms/:id/mute`, `POST /api/rooms/:id/remove`. Events: `room.participant.muted`, `room.participant.removed` (`new`).
- **UI:** participant row actions for the host, a notice for the affected person.
- **Repo placement:** `packages/core/src/online/moderation.ts` (`new`).
- **Dependencies:** SOC-1302, SOC-505, SOC-501.
- **Acceptance:**
  - [ ] Mute lasts only for the room session.
  - [ ] A removal refuses the next join to that room with a stated reason.
  - [ ] A participant has no mute or remove control.
  - [ ] A removed person can report the removal to the moderation queue.
- **Test plan:** a test that mute does not persist after the room closes; a test that a removal is scoped to one room; a test that the report carries the room id.
- **Sources:** our design; enforcement and reversibility are specified in SOC-505, and content filtering exists as `filterContentSafety` in `packages/core/src/online/index.ts`.
- **Baseline:** `[ ]` no in-room mute or removal. `[x]` a room-level content filter exists.
- **Arabic and RTL:** The notice is a full sentence in both languages; the room name and alias inside it keep their own direction.

### SOC-1304 Locking a room and admitting one person at a time

- **Parent / sub-features:** SOC-1301, SOC-1302.
- **What it does:** A host can lock a room so no one new joins, and can still admit a named person once.
- **Rules and edge cases:**
  - 1. Locking stops new joins immediately and the join screen says the room is locked, not full.
  - 2. A locked room keeps its existing participants and its timer running.
  - 3. The host can admit one named person while locked, and the admission is a single use.
  - 4. An admission expires after a stated window (`proposal`: 10 minutes) and is not reusable.
  - 5. Unlocking restores normal joins and does not disturb admissions already used.
  - 6. A locked room's code does not grant entry; the code and the lock are separate checks, and both are stated on the join screen.
  - 7. Locking is recorded as a host action in the room's action list with its time.
  - 8. A room that ends while locked simply ends; there is no lock state to clean up afterwards.
- **Data:** `online_rooms.locked_at` (`new` column), `room_admissions` (`new`): room_id, participant_id, expires_at, used_at.
- **API and events:** `POST /api/rooms/:id/lock`, `POST /api/rooms/:id/admit`. Events: `room.locked`, `room.admitted` (`new`).
- **UI:** lock toggle in the host strip, admit field.
- **Repo placement:** `packages/core/src/online/capacity.ts` (`new`).
- **Dependencies:** SOC-1301, SOC-1302, SOC-803.
- **Acceptance:**
  - [ ] A locked room refuses joins and says locked, not full.
  - [ ] An admission is single use and expires.
  - [ ] A code does not bypass a lock.
  - [ ] Locking appears in the room action list.
- **Test plan:** a fake clock test for admission expiry; a test that a code plus lock refuses; a test that unlock leaves used admissions used.
- **Sources:** our design; room codes and their alphabet are read from `packages/core/src/online/index.ts`, and code behaviour is specified in SOC-803.
- **Baseline:** `[ ]` no lock or single admission. `[x]` room codes exist.
- **Arabic and RTL:** The locked line and the admit field mirror; the room code stays left-to-right and is copyable.

### SOC-1305 The 500 character message limit and what a long paste does

- **Parent / sub-features:** SOC-301, SOC-503.
- **What it does:** Room messages stay within the repo's 500 character limit, and a longer paste is handled in a stated way instead of being silently cut.
- **Rules and edge cases:**
  - 1. The limit is the repo value `max(500)` on room message `content` in `packages/core/src/online/index.ts`, and the composer shows the remaining count from 100 characters left.
  - 2. A paste over the limit is refused at the composer with the limit named, and the text stays in the composer for the person to shorten.
  - 3. The server refuses an over-limit message even if the composer is bypassed, with the same limit named.
  - 4. A message at exactly 500 characters is accepted, and a test covers the boundary.
  - 5. Messages are counted in characters, not bytes, and an Arabic message of 500 characters is accepted.
  - 6. A message that fails `filterContentSafety` is refused with a neutral message and the composer keeps the text.
  - 7. A refused message is not stored and does not appear to anyone else.
  - 8. Rapid repeated sends are rate limited per participant, and the limit is stated after it is hit.
- **Data:** no new table; the limit is enforced on the existing message shape.
- **API and events:** `POST /api/rooms/:id/messages`. Events: `room.message.refused` with a reason code, no body (`new`).
- **UI:** composer with a remaining count and a refusal line.
- **Repo placement:** `MESSAGE_MAX_CHARS` in `packages/core/src/groups/messages.ts`, which returns `too_long` with the max and the length.
- **Dependencies:** SOC-301, SOC-503.
- **Acceptance:**
  - [ ] A 500 character message is accepted and 501 is refused.
  - [ ] An over-limit paste keeps the text in the composer.
  - [ ] The server enforces the same limit.
  - [ ] A refused message is not stored.
- **Test plan:** boundary tests at 499, 500 and 501; an Arabic 500 character test; a rate limit test with a fake clock.
- **Sources:** the limit and the content shape are read from `packages/core/src/online/index.ts` (`roomMessageSchema` `content`, line 70); the safety filter is `filterContentSafety` in the same file.
- **Baseline:** `[x]` the 500 character limit exists in the schema. `[ ]` no composer count and no stated refusal.
- **Arabic and RTL:** The remaining count is placed on the reading side of the composer and uses the user's numerals; the count is by character, so Arabic text is not cut early.

### SOC-1306 The room timer: who controls it and what a late join sees

- **Parent / sub-features:** SOC-302, SOC-1302.
- **What it does:** The room timer is a shared pomodoro or freeform clock, and control of it belongs to the host while everyone sees the same remaining time.
- **Rules and edge cases:**
  - 1. The two modes are `pomodoro` and `freeform` with 25 and 5 minute defaults, which are the repo values in `packages/core/src/online/index.ts`.
  - 2. Only host and co-host may start, pause, extend or skip a phase, and the controls are absent for participants.
  - 3. A phase change is broadcast with a server timestamp, and each client shows remaining time from that timestamp rather than from its own countdown.
  - 4. A late join sees the current phase and the remaining time, and is not started at the beginning of a phase.
  - 5. Extending a phase adds time to the running phase and is announced in the room as a host action.
  - 6. A participant who joins during a break sees the break, and the room does not restart the work phase for them.
  - 7. When the host leaves and a co-host takes over, the timer keeps running without a reset.
  - 8. The timer is a shared clock only; it records no per-person focus time and no completion count against a person.
- **Data:** `room_timer_state` (`new`): room_id, mode, phase, phase_started_at, phase_seconds, extended_seconds.
- **API and events:** `POST /api/rooms/:id/timer` with an action. Events: `room.timer.phase`, `room.timer.extended` (`new`).
- **UI:** timer bar in the room, host controls, break screen.
- **Repo placement:** `TimerState`, `timerRemaining`, `pause`, `resume` and `extend` in `packages/core/src/groups/room-host.ts`.
- **Dependencies:** SOC-302, SOC-1302.
- **Acceptance:**
  - [ ] Only host and co-host can change the phase.
  - [ ] Remaining time derives from the server timestamp.
  - [ ] A late join sees the current phase.
  - [ ] No per-person focus time is recorded.
- **Test plan:** a test with skewed client clocks; a test that a late join does not restart a phase; a test that host handover keeps the phase.
- **Sources:** the modes and the 25 and 5 minute defaults are read from `packages/core/src/online/index.ts`; the timer entry in this folder is SOC-302.
- **Baseline:** `[x]` timer modes and defaults exist. `[ ]` no shared timer state and no host control.
- **Arabic and RTL:** The remaining time renders with the user's numerals and keeps a fixed width so it does not jump; the timer bar mirrors.

### SOC-1307 What is kept after a room closes

- **Parent / sub-features:** SOC-301, REL-604.
- **What it does:** A closed room leaves a small record for the host and nothing that would let anyone reconstruct the conversation later.
- **Rules and edge cases:**
  - 1. After close, the room record keeps: room title, topic, start and end time, participant count, and the host action list.
  - 2. Messages are not kept after close, and there is no transcript, export or replay.
  - 3. The host action list is kept with actor aliases and times, and it is visible to the host and to moderation only.
  - 4. A report raised inside a room keeps the reported message text for the moderation queue, and that is the only path by which message text survives the room.
  - 5. Room records are deleted with the retention window for room metadata (`proposal`: 90 days), and the deletion is stated to the host when the room closes.
  - 6. A participant sees only that the room ended and how long it ran, not the action list.
  - 7. A room closed by a host who then deletes their account keeps the record with the actor alias replaced.
  - 8. Nothing in the room record is used for a learner statistic, a streak or a ranking.
- **Data:** `online_rooms.closed_at` (`new` column); `room_records` (`new`): room_id, title, topic, started_at, ended_at, participant_count.
- **API and events:** `POST /api/rooms/:id/end`. Events: `room.ended` (`new`).
- **UI:** room summary for the host after close.
- **Repo placement:** `packages/core/src/online/records.ts` (`new`).
- **Dependencies:** SOC-1303, SOC-506, REL-604.
- **Acceptance:**
  - [ ] No message text survives a closed room except through a report.
  - [ ] The host sees the summary and participants see only the end time.
  - [ ] Room metadata is deleted on the stated window.
  - [ ] No room record feeds a streak or a ranking.
- **Test plan:** a test that a closed room has no message rows; a test that a report keeps the reported text; a retention test with a fake clock.
- **Sources:** our design; deletion and retention are bounded by REL-604 and REL-605, and the append-only actor record follows the moderation log in SOC-506.
- **Baseline:** `[ ]` no room record and no close summary.
- **Arabic and RTL:** The summary mirrors; durations are written in the user's language with the user's numerals.

### SOC-1308 Reporting something said in a room, from inside the room

- **Parent / sub-features:** SOC-501, SOC-1303.
- **What it does:** A participant can report one message or one person without leaving the room, and the report carries what moderation needs.
- **Rules and edge cases:**
  - 1. The report control sits on a message and on a participant row, and both open the same short form with a fixed reason list.
  - 2. The report carries room id, message id or participant alias, the reported text when a message is reported, and the reporter's account; it does not carry the reporter's alias.
  - 3. The reporter sees a confirmation and nothing about what happens next, and is not told whether the same person was reported by others.
  - 4. The reported person is not notified of the report.
  - 5. A report can be made without leaving the room, and the room keeps working while it is sent.
  - 6. Reporting the same message twice from the same account creates one queue item, and a second report adds a count rather than a duplicate.
  - 7. A host report is treated the same as any other report and carries the host's account, with the role recorded.
  - 8. A report that fails to send tells the reporter plainly and offers a retry, and does not pretend to have been filed.
- **Data:** `reports` (existing in the moderation design, SOC-501) with `room_id` and `message_ref` (`new` fields).
- **API and events:** `POST /api/reports`. Events: `report.filed` (`new`), and no event to the reported person.
- **UI:** report action on a message and on a participant row.
- **Repo placement:** `packages/core/src/online/report.ts` (`new`).
- **Dependencies:** SOC-501, SOC-1303, SOC-505.
- **Acceptance:**
  - [ ] A report carries the room id and the reported text or alias.
  - [ ] The reporter's alias is not in the report.
  - [ ] A duplicate report increments a count instead of creating a second item.
  - [ ] A failed send is reported as failed.
- **Test plan:** a payload test asserting the reporter alias is absent; a duplicate report test; a failure path test.
- **Sources:** our design; the moderation queue and reasons are specified in SOC-501 and SOC-505.
- **Baseline:** `[ ]` no in-room report control.
- **Arabic and RTL:** The form mirrors and the reason list is written in the interface language; the confirmation is one short sentence.
