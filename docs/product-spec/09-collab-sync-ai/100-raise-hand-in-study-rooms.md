# 09.100 Raise hand in study rooms

Repo facts checked at commit 37105ab against apps/worker/src/study-room.ts and apps/worker/src/validation.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. A room is live, so hand state is not stored.

### COL-1030 Raise a hand in a room

- **Parent / sub-features:** parent COL-010, children COL-1030.1 to COL-1030.2
- **What it does:** A participant signals that they want to speak or ask.
- **Rules and edge cases:**
  1. A raised hand is a flag on the participant with a time.
  2. Each participant has one hand; raising twice does nothing.
  3. The host sees hands in the order they were raised.
  4. The host or the participant can lower a hand.
  5. A hand lowers on its own when the participant leaves.
  6. A test asserts that order follows raise time.
- **Data:** none; room state only, not stored.
- **API and events:** room message `hand_raise` on the worker socket.
- **UI:** a hand icon and an ordered list.
- **Repo placement:** `apps/worker/src/study-room.ts` (new)
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Order holds.
  - [ ] Auto lower works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] A study room exists in apps/worker/src/study-room.ts; no hand state.
- **Arabic and RTL:** The list order follows the room direction.

### COL-1031 Hand queue limits

- **Parent / sub-features:** parent COL-1030, children COL-1031.1 to COL-1031.2
- **What it does:** Bounds the queue in a room.
- **Rules and edge cases:**
  1. A room holds at most 50 participants, ROOM_MAX_PARTICIPANTS in apps/worker/src/validation.ts, so the queue holds at most 50.
  2. The host can clear the queue in one action.
  3. Clear sends one message to all participants.
  4. A new raise after clear is allowed at once.
  5. A host who leaves hands the queue to the next host.
  6. A test asserts that clear lowers every hand.
- **Data:** none.
- **API and events:** room message `hand_clear`.
- **UI:** a clear action.
- **Repo placement:** `apps/worker/src/validation.ts` (new)
- **Dependencies:** COL-1030
- **Acceptance:**
  - [ ] Clear lowers all.
  - [ ] Host handoff keeps queue.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ROOM_MAX_PARTICIPANTS exists; no queue.
- **Arabic and RTL:** None.

### COL-1032 Call on a participant

- **Parent / sub-features:** parent COL-1030, children COL-1032.1 to COL-1032.2
- **What it does:** The host picks who speaks next.
- **Rules and edge cases:**
  1. The host can call the first hand or any hand.
  2. A called participant gets a short notice.
  3. The hand lowers when the call starts.
  4. A call can be ended by the host.
  5. Only one call is active at a time.
  6. A test asserts that only one call is active.
- **Data:** none.
- **API and events:** room message `hand_call`.
- **UI:** a call button.
- **Repo placement:** `apps/worker/src/study-room.ts` (new)
- **Dependencies:** COL-1030
- **Acceptance:**
  - [ ] One call at a time.
  - [ ] Notice shown.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No call state exists.
- **Arabic and RTL:** The notice text is translated.

### COL-1033 Hand raise and young mode

- **Parent / sub-features:** parent COL-1030, children COL-1033.1 to COL-1033.2
- **What it does:** Limits who can see names.
- **Rules and edge cases:**
  1. Young members raise hands without a text note.
  2. Only the host sees names in the queue.
  3. Other participants see the count only.
  4. A teacher can turn hand raise off for a room.
  5. When off, the icon is hidden and queued hands lowered.
  6. A test asserts that other participants see only a count.
- **Data:** room setting; no stored data.
- **API and events:** room message `hand_policy`.
- **UI:** a room setting.
- **Repo placement:** `apps/worker/src/study-room.ts` (new)
- **Dependencies:** COL-1030
- **Acceptance:**
  - [ ] Names hidden.
  - [ ] Off clears queue.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No policy exists.
- **Arabic and RTL:** Setting label is translated.

### COL-1034 Hand raise reconnect

- **Parent / sub-features:** parent COL-1030, children COL-1034.1 to COL-1034.2
- **What it does:** States what happens after a drop.
- **Rules and edge cases:**
  1. A participant who reconnects within 60 seconds keeps the raised hand (proposal).
  2. After 60 seconds the hand is lowered.
  3. The queue position is by original raise time.
  4. A new tab of the same member shares one hand.
  5. The host sees a reconnecting mark during the wait.
  6. A test asserts the 60 second rule.
- **Data:** none.
- **API and events:** none.
- **UI:** a reconnecting mark.
- **Repo placement:** `apps/worker/src/study-room.ts` (new)
- **Dependencies:** COL-1030
- **Acceptance:**
  - [ ] Hand kept in window.
  - [ ] Dropped after.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No reconnect rule exists for hands.
- **Arabic and RTL:** None.

### COL-1035 Hand raise accessibility

- **Parent / sub-features:** parent COL-1030, children COL-1035.1 to COL-1035.2
- **What it does:** Makes the queue usable without a mouse.
- **Rules and edge cases:**
  1. The raise action has a keyboard shortcut.
  2. The queue is a labeled list read by screen readers.
  3. A new hand is announced politely once.
  4. Announcements are limited to 1 per 5 seconds (proposal).
  5. The icon has a text label, not color alone.
  6. A test asserts the announcement rate.
- **Data:** none.
- **API and events:** none.
- **UI:** labels and shortcut.
- **Repo placement:** `apps/web/src/study-room/hand-a11y.ts` (new)
- **Dependencies:** COL-1030
- **Acceptance:**
  - [ ] Keyboard works.
  - [ ] Rate holds.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No hand accessibility exists.
- **Arabic and RTL:** Labels exist in Arabic and read in logical order.
