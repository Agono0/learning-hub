# 09.101 Breakout groups in study rooms

Repo facts checked at commit 37105ab against apps/worker/src/study-room.ts and apps/worker/src/validation.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Breakouts are live room state.

### COL-1040 Breakout group in a room

- **Parent / sub-features:** parent COL-010, children COL-1040.1 to COL-1040.2
- **What it does:** The host splits a room into smaller groups.
- **Rules and edge cases:**
  1. A breakout is a named group of 2 to 10 participants (proposal).
  2. A room holds at most 10 breakouts (proposal).
  3. Names are 1 to 40 characters.
  4. A participant is in one breakout at a time.
  5. The main room stays open for the host.
  6. A test asserts that a participant is in one breakout only.
- **Data:** room state only, not stored.
- **API and events:** room message `breakout_create`.
- **UI:** a breakout panel.
- **Repo placement:** `apps/worker/src/study-room.ts`
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] One breakout each.
  - [ ] Size limits hold.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] A study room exists; no breakout.
- **Arabic and RTL:** Names keep their direction.

### COL-1041 Assign to breakouts

- **Parent / sub-features:** parent COL-1040, children COL-1041.1 to COL-1041.2
- **What it does:** States how participants are placed.
- **Rules and edge cases:**
  1. The host can assign by hand or at random.
  2. Random splits as evenly as possible.
  3. A late joiner goes to the main room.
  4. The host can move a participant at any time.
  5. A move sends one notice to that participant.
  6. A test asserts the even split.
- **Data:** none.
- **API and events:** room message `breakout_assign`.
- **UI:** drag and drop plus a random button.
- **Repo placement:** `apps/worker/src/study-room.ts`
- **Dependencies:** COL-1040
- **Acceptance:**
  - [ ] Even split.
  - [ ] Move notice sent.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No assignment exists.
- **Arabic and RTL:** The panel order flips in RTL.

### COL-1042 Breakout messages

- **Parent / sub-features:** parent COL-1040, children COL-1042.1 to COL-1042.2
- **What it does:** Scopes chat to the group.
- **Rules and edge cases:**
  1. Messages in a breakout go only to its members and the host.
  2. The 4,096 character frame limit, WS_MAX_MESSAGE_CHARS in apps/worker/src/validation.ts, applies, and the server keeps at most 500 characters of chat text.
  3. Messages are not kept after the breakout closes.
  4. The host can broadcast to all breakouts.
  5. A broadcast is marked as from the host.
  6. A test asserts that messages stay in the group.
- **Data:** none.
- **API and events:** room message `breakout_chat`.
- **UI:** a group chat pane.
- **Repo placement:** `apps/worker/src/validation.ts`
- **Dependencies:** COL-1040
- **Acceptance:**
  - [ ] Scoped delivery.
  - [ ] Limit holds.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] WS_MAX_MESSAGE_CHARS exists; no scoping.
- **Arabic and RTL:** Message direction is per message.

### COL-1043 Breakout timer and close

- **Parent / sub-features:** parent COL-1040, children COL-1043.1 to COL-1043.2
- **What it does:** Ends groups on time.
- **Rules and edge cases:**
  1. The host sets a duration from 1 to 120 minutes (proposal).
  2. A 1 minute warning is shown to members.
  3. At the end everyone returns to the main room.
  4. The host can close early.
  5. Closing does not close the room.
  6. A test asserts the warning.
- **Data:** none.
- **API and events:** room message `breakout_close`.
- **UI:** a countdown.
- **Repo placement:** `apps/worker/src/study-room.ts`
- **Dependencies:** COL-1040
- **Acceptance:**
  - [ ] Warning shown.
  - [ ] All return.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No timer exists.
- **Arabic and RTL:** Digits follow the locale.

### COL-1044 Breakout shared page

- **Parent / sub-features:** parent COL-1040, children COL-1044.1 to COL-1044.2
- **What it does:** Gives each group its own page copy to work on.
- **Rules and edge cases:**
  1. The host can pick a template page copied once per breakout.
  2. Each copy is a normal shared page owned by the host.
  3. Members of the group get editor access to their copy.
  4. On close the host keeps all copies.
  5. Access ends for members on close unless the host shares the copy.
  6. A test asserts that access ends on close.
- **Data:** copy rows; new migration, number assigned at implementation.
- **API and events:** `POST /api/rooms/:id/breakout-pages`.
- **UI:** a template picker.
- **Repo placement:** `packages/core/src/rooms/breakout-pages.ts` (new)
- **Dependencies:** COL-1040, COL-010
- **Acceptance:**
  - [ ] Copies made.
  - [ ] Access ends.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No page copy exists.
- **Arabic and RTL:** Titles keep their direction.

### COL-1045 Breakout and young mode

- **Parent / sub-features:** parent COL-1040, children COL-1045.1 to COL-1045.2
- **What it does:** Sets safety limits.
- **Rules and edge cases:**
  1. Young members join breakouts only when a teacher is in the room.
  2. The teacher can view any breakout.
  3. Breakout chat passes the content safety filter in packages/core/src/online/index.ts.
  4. A teacher leaving closes all breakouts.
  5. Closing sends everyone to the main room.
  6. A test asserts that breakouts close when the teacher leaves.
- **Data:** none.
- **API and events:** room message `breakout_policy`.
- **UI:** a notice.
- **Repo placement:** `apps/worker/src/study-room.ts`
- **Dependencies:** COL-1040
- **Acceptance:**
  - [ ] Teacher rule holds.
  - [ ] Filter applies.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] filterContentSafety exists; not used here.
- **Arabic and RTL:** Filter covers Arabic.
