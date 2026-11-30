# 09.68 Connection states in collaboration

Repo facts checked at commit 37105ab against `apps/worker/src/study-room.ts` (`MAX_REMEMBERED_JTIS=1000`), `apps/worker/src/validation.ts` and COL-013 (rate limits and backpressure). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. States what a member sees when the live connection is weak, lost or refused.

### COL-710 The four connection states

- **Parent / sub-features:** parent COL-013, children COL-710.1 to COL-710.2
- **What it does:** Names the states shown to a member.
- **Rules and edge cases:**
  1. States are connected, reconnecting, offline and refused.
  2. Only one state shows at a time, with the most severe winning.
  3. Connected shows nothing beyond a small dot.
  4. A state change shows after 2 seconds of stability to avoid flicker (proposal).
  5. The state is per surface (page, room), not per app.
  6. A test asserts the debounce and single state.
- **Data:** none.
- **API and events:** client events `conn.changed`.
- **UI:** a status dot and a line of text.
- **Repo placement:** `packages/core/src/collab/conn-state.ts` (new).
- **Dependencies:** COL-013
- **Acceptance:**
  - [ ] Four states.
  - [ ] Debounced.
  - [ ] One at a time.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No connection state model exists.
- **Arabic and RTL:** The dot is direction neutral; the text is Arabic-ready.

### COL-711 Reconnecting

- **Parent / sub-features:** parent COL-710, children COL-711.1 to COL-711.2
- **What it does:** States behavior while retrying.
- **Rules and edge cases:**
  1. Retries wait 1, 2, 4, 8 then 30 seconds between tries, with random jitter (proposal).
  2. Editing stays allowed and queues locally.
  3. After 60 seconds without success the state becomes offline.
  4. A manual retry resets the wait.
  5. A retry never sends the same queued edit twice (HIS-422).
  6. A test asserts the wait steps.
- **Data:** none.
- **API and events:** none.
- **UI:** a retry button.
- **Repo placement:** `packages/core/src/collab/reconnect.ts` (new).
- **Dependencies:** COL-710, COL-086 (resume of room state; this entry covers only the wait steps and the member-facing state), HIS-422
- **Acceptance:**
  - [ ] Waits follow the steps.
  - [ ] Edits queue.
  - [ ] No duplicate send.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No reconnect policy is stated.
- **Arabic and RTL:** Numbers use Western digits.

### COL-712 Refused connections

- **Parent / sub-features:** parent COL-710, children COL-712.1 to COL-712.2
- **What it does:** States what a refusal shows.
- **Rules and edge cases:**
  1. A full room (50 participants, COL-082) shows a room full message.
  2. A rate-limited member sees the wait time, not a count of attempts.
  3. An expired token shows a sign-in prompt, not an error code.
  4. A removed member sees no access and no detail about who removed them.
  5. Each refusal gives one next action.
  6. A test asserts one next action per refusal.
- **Data:** none.
- **API and events:** error codes `room_full`, `rate_limited`, `token_expired`, `no_access`.
- **UI:** a refusal panel.
- **Repo placement:** `packages/core/src/collab/refusal.ts` (new).
- **Dependencies:** COL-710, COL-082
- **Acceptance:**
  - [ ] Four refusals.
  - [ ] One next action each.
  - [ ] No removal detail.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] `ROOM_MAX_PARTICIPANTS=50` exists in `apps/worker/src/validation.ts`; refusal messaging does not.
- **Arabic and RTL:** Messages are Arabic-ready.

### COL-713 Replay protection and reconnects

- **Parent / sub-features:** parent COL-710, children COL-713.1 to COL-713.2
- **What it does:** States token reuse on reconnect.
- **Rules and edge cases:**
  1. A token is single use; a reconnect uses a new token.
  2. The worker remembers up to 1,000 recent token ids (`MAX_REMEMBERED_JTIS`).
  3. A replayed token is refused with `token_expired`.
  4. The client fetches a fresh token silently before showing sign-in.
  5. Failure to fetch shows the sign-in prompt once.
  6. A test asserts the replay refusal.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/collab/token-refresh.ts` (new).
- **Dependencies:** COL-710
- **Acceptance:**
  - [ ] Replays refused.
  - [ ] Silent refresh first.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] `MAX_REMEMBERED_JTIS=1000` exists in `apps/worker/src/study-room.ts`; the client refresh does not.
- **Arabic and RTL:** None.

### COL-714 Presence after a drop

- **Parent / sub-features:** parent COL-710, children COL-714.1 to COL-714.2
- **What it does:** States how others see a dropped member.
- **Rules and edge cases:**
  1. A dropped member stays shown for 30 seconds (proposal), then fades.
  2. A member who returns within the time shows no leave and join.
  3. A leave shows after the grace time only.
  4. Typing marks clear at once on drop.
  5. Grace time is the same in every room.
  6. A test asserts the grace behavior.
- **Data:** none.
- **API and events:** none.
- **UI:** a faded avatar.
- **Repo placement:** `packages/core/src/collab/grace.ts` (new).
- **Dependencies:** COL-710, COL-004
- **Acceptance:**
  - [ ] Grace is 30 seconds.
  - [ ] Quick returns are silent.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No grace time exists.
- **Arabic and RTL:** None.

### COL-715 Telling a member what is safe

- **Parent / sub-features:** parent COL-710, children COL-715.1 to COL-715.2
- **What it does:** States the offline message.
- **Rules and edge cases:**
  1. Offline shows that edits are saved on this device and will sync.
  2. It never says changes are lost unless they cannot be stored.
  3. A storage failure shows a distinct blocked state with the reason.
  4. The message links to the sync status surface (HIS-033).
  5. Messages avoid error codes in the main text.
  6. A test asserts the storage failure state.
- **Data:** none.
- **API and events:** none.
- **UI:** an offline banner.
- **Repo placement:** `packages/core/src/collab/offline-message.ts` (new).
- **Dependencies:** COL-710, HIS-033
- **Acceptance:**
  - [ ] Safe state is stated.
  - [ ] Storage failure is distinct.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No offline message exists.
- **Arabic and RTL:** The banner is Arabic-ready.
