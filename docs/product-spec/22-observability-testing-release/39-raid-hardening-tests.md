# 22.39 Raid room hardening tests

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `apps/worker/tests/raid-hardening.test.ts` (474 lines; test names and assertions read up to line 330, and test names to the end) and `apps/worker/src/raid-validation.ts:23` to `:26` (frame cap 1024, 25 log entries, max members from the room constant). Groups: raid join bounds, roster and membership, create boss key, init validation and boss key omission. The raid room code in `apps/worker/src/boss-raid.ts` was not read and the tests were not run here.

### REL-2692 Join frame bounds

- **Parent / sub-features:** REL-2674.
- **What it does:** A join message is size checked before it changes anything.
- **Rules and edge cases:**
  - 1. The frame cap is 1024 bytes, set in `apps/worker/src/raid-validation.ts:25`.
  - 2. The worst legitimate join is over 300 bytes and under the cap.
  - 3. An id of 64 and an alias of 40 characters pass, and 65 and 41 fail.
  - 4. An empty id and a blank alias fail.
  - 5. Wrong types and control characters fail.
  - 6. Frame size counts UTF-8 bytes, so a euro sign is 3 and a binary buffer counts its length.
  - 7. The tests use real sizes and not guesses.
  - 8. Arabic aliases count by bytes and not characters, so 40 Arabic letters can pass the character limit and still fit, `[unverified]`.
- **Data:** room state in worker storage.
- **API and events:** the raid room socket frames and the create and init routes with their codes.
- **UI:** none.
- **Repo placement:** `apps/worker/tests/raid-hardening.test.ts`:`:76` to `:126`.
- **Dependencies:** REL-2692.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a mutation check that removes the guard and fails the test; a repeat run.
- **Sources:** `apps/worker/tests/raid-hardening.test.ts`:`:76` to `:126`.
- **Baseline:** `[x]` tests exist.
- **Arabic and RTL:** Arabic letters are 2 bytes each in UTF-8.

### REL-2693 Bad frames change nothing

- **Parent / sub-features:** REL-2692.
- **What it does:** Refused joins leave storage and the socket as they were.
- **Rules and edge cases:**
  - 1. Invalid joins over the socket give error codes and no state change.
  - 2. The stored raid is not created by a bad join.
  - 3. The socket has no attachment after a refusal.
  - 4. A frame exactly at the cap is accepted and one byte over is refused with frame too large.
  - 5. An oversize binary frame is refused with the same code.
  - 6. The stored raid with a full roster stays under 32768 bytes of JSON.
  - 7. A huge alias of 200000 characters is refused.
  - 8. The tests assert the code list and equal snapshots.
- **Data:** room state in worker storage.
- **API and events:** the raid room socket frames and the create and init routes with their codes.
- **UI:** none.
- **Repo placement:** `apps/worker/tests/raid-hardening.test.ts`:`:127` to `:186`.
- **Dependencies:** REL-2692.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a mutation check that removes the guard and fails the test; a repeat run.
- **Sources:** `apps/worker/tests/raid-hardening.test.ts`:`:127` to `:186`.
- **Baseline:** `[x]` tests exist.
- **Arabic and RTL:** Codes are shown as translated messages.

### REL-2694 Roster and identity on sockets

- **Parent / sub-features:** REL-2692.
- **What it does:** One live socket owns one member id.
- **Rules and edge cases:**
  - 1. A legitimate join starts the fight and sends a state frame.
  - 2. A join with an id that belongs to another live socket is refused with id in use and leaves the first member intact.
  - 3. A socket that changes identity removes its prior member.
  - 4. A repeat join of the same id on the same socket changes nothing.
  - 5. A disconnect frees the id so a reconnect can join.
  - 6. A disconnect of one member leaves the others.
  - 7. The tests assert member lists and damage dealt.
  - 8. The room never lets one device act as two members.
- **Data:** room state in worker storage.
- **API and events:** the raid room socket frames and the create and init routes with their codes.
- **UI:** none.
- **Repo placement:** `apps/worker/tests/raid-hardening.test.ts`:`:187` to `:253`.
- **Dependencies:** REL-2692.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a mutation check that removes the guard and fails the test; a repeat run.
- **Sources:** `apps/worker/tests/raid-hardening.test.ts`:`:187` to `:253`.
- **Baseline:** `[x]` tests exist.
- **Arabic and RTL:** Codes are shown as translated messages.

### REL-2695 Full rosters

- **Parent / sub-features:** REL-2692.
- **What it does:** The roster has a cap and a full room refuses cleanly.
- **Rules and edge cases:**
  - 1. The cap is the room's maximum participants constant.
  - 2. The next join gets room full and no mutation.
  - 3. The refused socket has no attachment.
  - 4. A member of a full roster can switch identity on its own socket.
  - 5. The switch frees the old id and adds the new one.
  - 6. The state snapshot is equal before and after the refused join.
  - 7. A room's size is public, member ids are not shown to outsiders, `[unverified]`.
  - 8. The tests assert the code and equal snapshots.
- **Data:** room state in worker storage.
- **API and events:** the raid room socket frames and the create and init routes with their codes.
- **UI:** none.
- **Repo placement:** `apps/worker/tests/raid-hardening.test.ts`:`:254` to `:279`.
- **Dependencies:** REL-2692.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a mutation check that removes the guard and fails the test; a repeat run.
- **Sources:** `apps/worker/tests/raid-hardening.test.ts`:`:254` to `:279`.
- **Baseline:** `[x]` tests exist.
- **Arabic and RTL:** Codes are shown as translated messages.

### REL-2696 Damage clamp and the combat log bound

- **Parent / sub-features:** REL-2692.
- **What it does:** One hit cannot be larger than allowed and the log stays small.
- **Rules and edge cases:**
  - 1. Damage is clamped to 1 to 100 per hit.
  - 2. The test asserts boss hit points 900 then 899 for the clamp edges.
  - 3. The combat log keeps 25 entries.
  - 4. Each log line is at most 160 characters.
  - 5. The log never holds a member's private data.
  - 6. Damage is a game number and never a ranking.
  - 7. No money or reward is attached.
  - 8. The tests assert the entry count and line length.
- **Data:** room state in worker storage.
- **API and events:** the raid room socket frames and the create and init routes with their codes.
- **UI:** none.
- **Repo placement:** `apps/worker/tests/raid-hardening.test.ts`:`:280` to `:294` and `:26`.
- **Dependencies:** REL-2692.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a mutation check that removes the guard and fails the test; a repeat run.
- **Sources:** `apps/worker/tests/raid-hardening.test.ts`:`:280` to `:294` and `:26`.
- **Baseline:** `[x]` tests exist.
- **Arabic and RTL:** Codes are shown as translated messages.

### REL-2697 Create and init validation

- **Parent / sub-features:** REL-2692.
- **What it does:** Room creation accepts only known fields and own boss keys.
- **Rules and edge cases:**
  - 1. A boss key that is a prototype name or a bad type answers 400.
  - 2. An own key and the default are accepted, and an absent key defaults to chronos.
  - 3. Null or invalid keys are refused.
  - 4. The init body is accepted exactly as the create route sends it and only those fields are stored.
  - 5. Bounds are accepted exactly and one beyond is refused.
  - 6. Malformed bodies are refused before any mutation or storage write.
  - 7. The init route is not reachable from the public worker, only create and the socket path reach the room.
  - 8. The tests assert the status codes and the unreachable init.
- **Data:** room state in worker storage.
- **API and events:** the raid room socket frames and the create and init routes with their codes.
- **UI:** none.
- **Repo placement:** `apps/worker/tests/raid-hardening.test.ts`:`:295` to `:475`.
- **Dependencies:** REL-2692.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a mutation check that removes the guard and fails the test; a repeat run.
- **Sources:** `apps/worker/tests/raid-hardening.test.ts`:`:295` to `:475`.
- **Baseline:** `[x]` tests exist.
- **Arabic and RTL:** Codes are shown as translated messages.
