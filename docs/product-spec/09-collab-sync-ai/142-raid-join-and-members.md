# 09.142 Raid join and members

Repo facts checked at commit 37105ab by reading apps/worker/src/boss-raid.ts and apps/worker/src/raid-validation.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1450 Raid join frame

- **Parent / sub-features:** parent COL-010, children COL-1450.1 to COL-1450.2
- **What it does:** Pins what a raid join message must hold.
- **Rules and edge cases:**
  1. The frame is a JSON message of type join with a member object.
  2. member.id is a text of 1 to 64 characters with no control characters.
  3. member.alias is a text of 1 to 40 characters, no control characters, and not only spaces.
  4. No character set is enforced on the id.
  5. Any failure sends an error frame with the code invalid_join.
  6. A test asserts that an alias of spaces gives invalid_join.
- **Data:** none.
- **API and events:** join frame, error frame.
- **UI:** a join form with the alias field.
- **Repo placement:** `apps/worker/src/raid-validation.ts`
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Limits exact.
  - [ ] One code.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] raid-validation.ts parseRaidJoin enforces these.
- **Arabic and RTL:** The alias may be Arabic; length counts code units.

### COL-1451 Frame size cap

- **Parent / sub-features:** parent COL-1450, children COL-1451.1 to COL-1451.2
- **What it does:** Pins the message size limit.
- **Rules and edge cases:**
  1. Any frame over 1,024 bytes (UTF-8) is refused with frame_too_large.
  2. The size is measured before the text is parsed.
  3. Binary frames are measured by byte length and then ignored.
  4. A legitimate join is far under the cap.
  5. The refusal keeps the socket open.
  6. A test asserts that a 1,025 byte frame is refused.
- **Data:** none.
- **API and events:** error frame frame_too_large.
- **UI:** none.
- **Repo placement:** `apps/worker/src/raid-validation.ts`
- **Dependencies:** COL-1450
- **Acceptance:**
  - [ ] 1,024 bytes.
  - [ ] Before parse.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] boss-raid.ts checks frameByteLength first.
- **Arabic and RTL:** Arabic letters take 2 bytes each in UTF-8.

### COL-1452 One member per id

- **Parent / sub-features:** parent COL-1450, children COL-1452.1 to COL-1452.2
- **What it does:** States how a duplicate id is handled.
- **Rules and edge cases:**
  1. A second socket that joins with an id already held by a live socket gets id_in_use.
  2. The first socket keeps its place.
  3. A join again by the same socket with the same id changes nothing.
  4. A socket that joins under a new id drops its old identity first, so no ghost stays.
  5. The id on the socket is kept in its attachment.
  6. A test asserts that id_in_use leaves the member list unchanged.
- **Data:** socket attachment holds memberId.
- **API and events:** error frame id_in_use.
- **UI:** a message that the name is in use.
- **Repo placement:** `apps/worker/src/boss-raid.ts`
- **Dependencies:** COL-1450
- **Acceptance:**
  - [ ] No takeover.
  - [ ] No ghost.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] boss-raid.ts does these checks in the join branch.
- **Arabic and RTL:** Message is translated.

### COL-1453 Raid size

- **Parent / sub-features:** parent COL-1450, children COL-1453.1 to COL-1453.2
- **What it does:** Pins the member cap.
- **Rules and edge cases:**
  1. The cap is 50 members, the same as a study room.
  2. A join that would make 51 gets room_full.
  3. The count ignores the joiner's own earlier entry.
  4. A leaving socket frees its place at once.
  5. The cap is not set per raid.
  6. A test asserts the 51st join is refused.
- **Data:** none.
- **API and events:** error frame room_full.
- **UI:** a raid full message.
- **Repo placement:** `apps/worker/src/raid-validation.ts`
- **Dependencies:** COL-1450
- **Acceptance:**
  - [ ] 50.
  - [ ] Own entry ignored.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] RAID_LIMITS.maxMembers is ROOM_MAX_PARTICIPANTS.
- **Arabic and RTL:** Message is translated.

### COL-1454 Start of the fight

- **Parent / sub-features:** parent COL-1450, children COL-1454.1 to COL-1454.2
- **What it does:** States when a raid starts.
- **Rules and edge cases:**
  1. A new member starts with 0 damage and alive.
  2. When the raid is waiting and at least one member is present, the status becomes fighting.
  3. No ready check or minimum party exists.
  4. A raid that is victory or defeat does not return to fighting on a join.
  5. The new state is saved and sent to every socket.
  6. A test asserts that the first join starts the fight.
- **Data:** raid status.
- **API and events:** state frame.
- **UI:** a lobby that starts at once.
- **Repo placement:** `apps/worker/src/boss-raid.ts`
- **Dependencies:** COL-1450
- **Acceptance:**
  - [ ] First join starts.
  - [ ] No ready check.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] boss-raid.ts sets fighting on a join in waiting.
- **Arabic and RTL:** None.

### COL-1455 Leaving a raid

- **Parent / sub-features:** parent COL-1450, children COL-1455.1 to COL-1455.2
- **What it does:** States what a close does.
- **Rules and edge cases:**
  1. A closed or failed socket removes its member.
  2. The new state is saved and sent to the rest.
  3. The member's damage leaves with them (the boss health stays lowered).
  4. The raid does not go back to waiting when empty.
  5. A member who rejoins starts at 0 damage.
  6. A test asserts that damage is lost on rejoin.
- **Data:** members list.
- **API and events:** state frame.
- **UI:** a member left line.
- **Repo placement:** `apps/worker/src/boss-raid.ts`
- **Dependencies:** COL-1450
- **Acceptance:**
  - [ ] Removed.
  - [ ] Damage reset.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] boss-raid.ts removes the member on close and error.
- **Arabic and RTL:** None.
