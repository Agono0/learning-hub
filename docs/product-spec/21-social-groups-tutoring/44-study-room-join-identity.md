# 21.44 Study room join identity

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `apps/worker/tests/signed.test.ts` lines 347 to 488 (the study room join identity tests: server chosen anonymous ids, a signed assertion binding the registered id and alias, replay and takeover refusals, bad assertions never downgrading, no switch after join, no trusted host fails closed, and the 1000 id bound). The room code in `apps/worker/src/study-room.ts` was not read and the tests were not run here.

### SOC-2521 Joining a study room

- **Parent / sub-features:** SOC-2415 area 21.
- **What it does:** A person joins a room as anonymous or with a signed assertion.
- **Rules and edge cases:**
  - 1. An anonymous join gets an id chosen by the server, in the form anon plus 16 hex digits.
  - 2. An anonymous person cannot pick or replace an id.
  - 3. A valid assertion for a registered key binds the stored id and alias and shows the person as verified.
  - 4. The alias comes from the registered record and not from the join message.
  - 5. One person appears once in the room.
  - 6. A socket that has joined cannot switch identity with a second join.
  - 7. The room list in the test shows id, alias and verified.
  - 8. The tests assert these lists.
- **Data:** the study room participant list.
- **API and events:** the study room socket join with its close codes.
- **UI:** a study room.
- **Repo placement:** `apps/worker/tests/signed.test.ts`:`:347` to `:379` and `:443` to `:454`.
- **Dependencies:** SOC-2521.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a repeat run; a mutation check that removes the guard and fails the test.
- **Sources:** `apps/worker/tests/signed.test.ts`:`:347` to `:379` and `:443` to `:454`.
- **Baseline:** `[x]` tests exist.
- **Arabic and RTL:** Aliases may be Arabic and are shown right to left.

### SOC-2522 Replay and takeover

- **Parent / sub-features:** SOC-2521.
- **What it does:** One assertion works once, and a second socket cannot take a live seat.
- **Rules and edge cases:**
  - 1. Replaying the same assertion closes the socket with the code replayed and keeps the existing participant.
  - 2. A second socket with a fresh assertion cannot take over a live participant and closes with already joined.
  - 3. The room still has one member after both attempts.
  - 4. The seat belongs to the first live socket.
  - 5. A refusal is a close code and not a message the other person sees.
  - 6. No member is removed by a refused join.
  - 7. The learner can rejoin after leaving.
  - 8. The tests assert the codes and the room size.
- **Data:** the study room participant list.
- **API and events:** the study room socket join with its close codes.
- **UI:** a study room.
- **Repo placement:** `apps/worker/tests/signed.test.ts`:`:380` to `:413`.
- **Dependencies:** SOC-2521.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a repeat run; a mutation check that removes the guard and fails the test.
- **Sources:** `apps/worker/tests/signed.test.ts`:`:380` to `:413`.
- **Baseline:** `[x]` tests exist.
- **Arabic and RTL:** Aliases may be Arabic and are shown right to left.

### SOC-2523 Bad assertions never downgrade

- **Parent / sub-features:** SOC-2521.
- **What it does:** A bad credential is refused and never turned into an anonymous join.
- **Rules and edge cases:**
  - 1. A wrong room, a wrong audience, an expired time, a too long assertion and a bad signature each close with invalid assertion.
  - 2. A valid assertion from an unregistered key closes with register required.
  - 3. With no trusted host configured the close code is audience unconfigured.
  - 4. In every case the room list stays empty.
  - 5. A person who wants to join anonymously must send no credential.
  - 6. The messages shown to the person are plain.
  - 7. No close code names the key owner.
  - 8. The tests assert the codes and the empty room.
- **Data:** the study room participant list.
- **API and events:** the study room socket join with its close codes.
- **UI:** a study room.
- **Repo placement:** `apps/worker/tests/signed.test.ts`:`:414` to `:466`.
- **Dependencies:** SOC-2521.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a repeat run; a mutation check that removes the guard and fails the test.
- **Sources:** `apps/worker/tests/signed.test.ts`:`:414` to `:466`.
- **Baseline:** `[x]` tests exist.
- **Arabic and RTL:** Aliases may be Arabic and are shown right to left.

### SOC-2524 Remembered assertion ids are bounded

- **Parent / sub-features:** SOC-2521.
- **What it does:** The room keeps a limited list of used assertion ids.
- **Rules and edge cases:**
  - 1. The stored map holds at most 1000 ids.
  - 2. Expired ids are pruned.
  - 3. When the map is full a new assertion is refused with the close code busy.
  - 4. The refused id is not stored.
  - 5. A full map cannot be filled by one person's flood, `[unverified]`.
  - 6. The limit keeps room storage small.
  - 7. The learner sees a try again later message.
  - 8. The test asserts 1000 ids, the pruned old id and the busy close.
- **Data:** the study room participant list.
- **API and events:** the study room socket join with its close codes.
- **UI:** a study room.
- **Repo placement:** `apps/worker/tests/signed.test.ts`:`:467` to `:488`.
- **Dependencies:** SOC-2521.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a repeat run; a mutation check that removes the guard and fails the test.
- **Sources:** `apps/worker/tests/signed.test.ts`:`:467` to `:488`.
- **Baseline:** `[x]` test exists.
- **Arabic and RTL:** Aliases may be Arabic and are shown right to left.

### SOC-2525 Rooms are not rankings

- **Parent / sub-features:** SOC-2521.
- **What it does:** A room lists people and shows no score.
- **Rules and edge cases:**
  - 1. The room list holds id, alias and the verified flag only in the test.
  - 2. No score, rank or level is in the list.
  - 3. Verified means the key is registered, not that the person is better.
  - 4. Aliases are shown as given by the registered record.
  - 5. Anonymous people show a neutral alias, `[unverified]`.
  - 6. No price is involved in joining.
  - 7. The list is in joined order, not sorted by a score, `[unverified]`.
  - 8. A test scans the room list keys for rank and score and asserts none.
- **Data:** the study room participant list.
- **API and events:** the study room socket join with its close codes.
- **UI:** a study room.
- **Repo placement:** `apps/worker/tests/signed.test.ts`:`:347` to `:379`.
- **Dependencies:** SOC-2521.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a repeat run; a mutation check that removes the guard and fails the test.
- **Sources:** `apps/worker/tests/signed.test.ts`:`:347` to `:379`.
- **Baseline:** `[x]` the list shape, the scan `[ ]`.
- **Arabic and RTL:** Aliases may be Arabic and are shown right to left.

### SOC-2526 Why identity is signed

- **Parent / sub-features:** SOC-2521.
- **What it does:** The signature proves a device key, and registration links it to an alias.
- **Rules and edge cases:**
  - 1. A signed assertion carries a room, an audience, a time and an id of its own.
  - 2. The audience is pinned to the expected host and not the request host, as REL-2699 shows for publish.
  - 3. The key must be registered, so signing alone is not enough.
  - 4. The alias is chosen at registration.
  - 5. A lost key means a new registration, `[unverified]`.
  - 6. Keys never leave the device.
  - 7. No assertion is stored beyond its id.
  - 8. The tests assert the refusals above.
- **Data:** the study room participant list.
- **API and events:** the study room socket join with its close codes.
- **UI:** a study room.
- **Repo placement:** `apps/worker/tests/signed.test.ts`:`:414` to `:442`.
- **Dependencies:** SOC-2521.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a repeat run; a mutation check that removes the guard and fails the test.
- **Sources:** `apps/worker/tests/signed.test.ts`:`:414` to `:442`.
- **Baseline:** `[x]` tests exist.
- **Arabic and RTL:** Aliases may be Arabic and are shown right to left.
