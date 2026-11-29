# 09.125 Room review counts and recap

Repo facts checked at commit 37105ab against apps/worker/src/study-room.ts (cardsReviewed, review_bump). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Counts are numbers only and never hold card content.

### COL-1280 Review count in a room

- **Parent / sub-features:** parent COL-084, children COL-1280.1 to COL-1280.2
- **What it does:** States the per participant counter the room already keeps.
- **Rules and edge cases:**
  1. Each participant has cardsReviewed, starting at 0.
  2. The `review_bump` message adds 1 for the sender's participant only.
  3. The handler reads the participant id from the socket attachment, not from the message.
  4. The counter is cleared when participants are cleared on boot.
  5. The count is broadcast to everyone in the room.
  6. A test asserts that a bump changes only the sender's count.
- **Data:** existing participant field; no new migration.
- **API and events:** existing `review_bump` message.
- **UI:** a count next to each name.
- **Repo placement:** `apps/worker/src/study-room.ts` (new)
- **Dependencies:** COL-084
- **Acceptance:**
  - [ ] Only sender changes.
  - [ ] Broadcast sent.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] study-room.ts keeps cardsReviewed and bumps it.
- **Arabic and RTL:** Counts follow the locale digits.

### COL-1281 Review count limits

- **Parent / sub-features:** parent COL-1280, children COL-1281.1 to COL-1281.2
- **What it does:** Stops false counts.
- **Rules and edge cases:**
  1. A client may bump at most 1 time per second (proposal).
  2. A bump needs the participant to have an open study session (proposal).
  3. Counts cannot go down.
  4. A count above 10,000 is refused as invalid (proposal).
  5. A refused bump returns a plain error to the sender only.
  6. A test asserts the 1 per second limit.
- **Data:** none.
- **API and events:** error code `bump_rate_limited`.
- **UI:** none.
- **Repo placement:** `apps/worker/src/study-room.ts` (new)
- **Dependencies:** COL-1280
- **Acceptance:**
  - [ ] Rate holds.
  - [ ] Cap holds.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No limit exists on review_bump.
- **Arabic and RTL:** None.

### COL-1282 Room recap

- **Parent / sub-features:** parent COL-1280, children COL-1282.1 to COL-1282.2
- **What it does:** Shows a summary when a session ends.
- **Rules and edge cases:**
  1. The recap shows time in the room, phases done and the member's own review count.
  2. It shows the room total as a number, not a ranking.
  3. It holds no card content.
  4. It appears once per member per session.
  5. It can be dismissed and is not stored beyond 7 days (proposal).
  6. A test asserts that no card content is in the recap.
- **Data:** recap rows; new migration, number assigned at implementation.
- **API and events:** `GET /api/rooms/:id/recap`.
- **UI:** a recap card.
- **Repo placement:** `packages/core/src/rooms/recap.ts` (new)
- **Dependencies:** COL-1280, COL-1270
- **Acceptance:**
  - [ ] No content.
  - [ ] Once only.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No recap exists.
- **Arabic and RTL:** Digits follow the locale.

### COL-1283 Recap privacy

- **Parent / sub-features:** parent COL-1282, children COL-1283.1 to COL-1283.2
- **What it does:** States who sees what.
- **Rules and edge cases:**
  1. A member sees only their own numbers and the room total.
  2. No names appear in a recap.
  3. A host sees the same recap, not per person counts.
  4. Young members' recaps hide the room total unless a teacher turns it on.
  5. Recaps are not included in exports.
  6. A test asserts that no names appear.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/rooms/recap-privacy.ts` (new)
- **Dependencies:** COL-1282
- **Acceptance:**
  - [ ] No names.
  - [ ] Young rule holds.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No recap privacy exists.
- **Arabic and RTL:** None.

### COL-1284 Session end detection

- **Parent / sub-features:** parent COL-1282, children COL-1284.1 to COL-1284.2
- **What it does:** Decides when a session has ended.
- **Rules and edge cases:**
  1. A session ends when the last participant leaves or after 30 minutes without a message or bump (proposal).
  2. Rejoining within 5 minutes continues the session.
  3. A new session starts after that.
  4. A session has an id used by the recap.
  5. The id is not shown to members.
  6. A test asserts that a 5 minute rejoin continues the session.
- **Data:** session id on room state; new migration, number assigned at implementation.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/worker/src/study-room.ts` (new)
- **Dependencies:** COL-1282
- **Acceptance:**
  - [ ] Rules hold.
  - [ ] Id hidden.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No session id exists.
- **Arabic and RTL:** None.

### COL-1285 Recap sharing

- **Parent / sub-features:** parent COL-1282, children COL-1285.1 to COL-1285.2
- **What it does:** Lets a member share their own recap.
- **Rules and edge cases:**
  1. A member can copy their recap as text.
  2. The text holds numbers only and the room title.
  3. The room title is included only if the member keeps it on.
  4. No link is made.
  5. Copy is local and sends nothing.
  6. A test asserts that no link is made.
- **Data:** none.
- **API and events:** none.
- **UI:** a copy action.
- **Repo placement:** `packages/core/src/rooms/recap-share.ts` (new)
- **Dependencies:** COL-1282
- **Acceptance:**
  - [ ] Text only.
  - [ ] Title optional.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No sharing exists.
- **Arabic and RTL:** The text keeps the member language.
