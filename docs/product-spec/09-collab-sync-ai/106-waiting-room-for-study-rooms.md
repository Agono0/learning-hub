# 09.106 Waiting room for study rooms

Repo facts checked at commit 37105ab against apps/worker/src/study-room.ts and apps/worker/src/validation.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. The waiting list is live state.

### COL-1090 Waiting room

- **Parent / sub-features:** parent COL-010, children COL-1090.1 to COL-1090.2
- **What it does:** A host admits people one by one before they enter a room.
- **Rules and edge cases:**
  1. A room can turn the waiting room on or off.
  2. A person with a valid invite enters the waiting room, not the room.
  3. The host sees the waiting list with names and time.
  4. The host admits or declines each person.
  5. A person waits at most 10 minutes (proposal), then is told the host did not answer.
  6. A test asserts the 10 minute limit.
- **Data:** none; live state only.
- **API and events:** room message `lobby_join`.
- **UI:** a waiting list.
- **Repo placement:** `apps/worker/src/study-room.ts` (new)
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Admit works.
  - [ ] Timeout works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] A study room and invite tokens exist in apps/worker/src/study-room.ts; no waiting room.
- **Arabic and RTL:** Names keep their direction.

### COL-1091 Waiting room capacity

- **Parent / sub-features:** parent COL-1090, children COL-1091.1 to COL-1091.2
- **What it does:** Bounds the list.
- **Rules and edge cases:**
  1. The room limit of 50, ROOM_MAX_PARTICIPANTS in apps/worker/src/validation.ts, counts only admitted people.
  2. The waiting list holds at most 20 people (proposal).
  3. Over 20 new people are refused with a plain message.
  4. Admitting stops when the room is full.
  5. A full room tells the host once.
  6. A test asserts that waiting people do not count toward 50.
- **Data:** none.
- **API and events:** error code `lobby_full`.
- **UI:** a full note.
- **Repo placement:** `apps/worker/src/validation.ts` (new)
- **Dependencies:** COL-1090
- **Acceptance:**
  - [ ] Count rule holds.
  - [ ] Refusal shown.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ROOM_MAX_PARTICIPANTS exists; no waiting list.
- **Arabic and RTL:** Note text is translated.

### COL-1092 Auto admit rules

- **Parent / sub-features:** parent COL-1090, children COL-1092.1 to COL-1092.2
- **What it does:** Lets the host skip the wait for trusted people.
- **Rules and edge cases:**
  1. Members of the host's class group can be admitted automatically.
  2. A person who was admitted before in this room is admitted again.
  3. Auto admit never applies to guests.
  4. The host can turn it off at any time.
  5. Each auto admit is listed in the room log.
  6. A test asserts that guests are never auto admitted.
- **Data:** none.
- **API and events:** room message `lobby_policy`.
- **UI:** a setting.
- **Repo placement:** `apps/worker/src/study-room.ts` (new)
- **Dependencies:** COL-1090
- **Acceptance:**
  - [ ] Rules apply.
  - [ ] Guests held.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No auto admit exists.
- **Arabic and RTL:** Setting label is translated.

### COL-1093 Invite token and waiting room

- **Parent / sub-features:** parent COL-1090, children COL-1093.1 to COL-1093.2
- **What it does:** Ties tokens to the lobby.
- **Rules and edge cases:**
  1. An invite token works once per person.
  2. The server remembers up to 1,000 used token ids, MAX_REMEMBERED_JTIS in apps/worker/src/study-room.ts.
  3. A used token cannot enter again, even after being declined.
  4. The host can issue a new token for a declined person.
  5. Tokens expire as before.
  6. A test asserts that a used token is refused.
- **Data:** none.
- **API and events:** error code `token_used`.
- **UI:** an error note.
- **Repo placement:** `apps/worker/src/study-room.ts` (new)
- **Dependencies:** COL-1090
- **Acceptance:**
  - [ ] Reuse refused.
  - [ ] New token works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] Token memory exists; no lobby link.
- **Arabic and RTL:** Error text is translated.

### COL-1094 Waiting room and young mode

- **Parent / sub-features:** parent COL-1090, children COL-1094.1 to COL-1094.2
- **What it does:** Sets limits for young members.
- **Rules and edge cases:**
  1. Young members always wait for a teacher.
  2. A room with only young members and no teacher cannot start.
  3. The teacher sees the age band, not the birth date.
  4. Declined young members get a neutral message.
  5. Teachers cannot be declined by young members.
  6. A test asserts that a room without a teacher cannot start.
- **Data:** none.
- **API and events:** none.
- **UI:** a neutral message.
- **Repo placement:** `apps/worker/src/study-room.ts` (new)
- **Dependencies:** COL-1090
- **Acceptance:**
  - [ ] Teacher required.
  - [ ] Message neutral.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No young lobby rule exists.
- **Arabic and RTL:** Message text is translated.

### COL-1095 Waiting room reconnect

- **Parent / sub-features:** parent COL-1090, children COL-1095.1 to COL-1095.2
- **What it does:** States drops in the waiting state.
- **Rules and edge cases:**
  1. A person who reconnects within 60 seconds keeps their place (proposal).
  2. After 60 seconds the place is lost.
  3. A host reconnecting sees the current list.
  4. The list is rebuilt from live state.
  5. A host who leaves hands the list to the next host.
  6. A test asserts that the place is kept in the window.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/worker/src/study-room.ts` (new)
- **Dependencies:** COL-1090
- **Acceptance:**
  - [ ] Place kept.
  - [ ] Handoff works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No lobby reconnect exists.
- **Arabic and RTL:** None.
