# 22.36 League room contract tests

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `apps/worker/tests/league-room.test.ts` (554 lines): test names and key assertions read from the file (init 201 then 409, signed join one write, 401 and 400 on bad envelopes, replayed nonce 400, concurrency, 503 rollback, restart recovery, corrupt blob ignored, public view hides answers, advisory flags do not change points, 413 oversized body, own clock for duel timing, flag exactly true else 503, id and date validation, 405, league isolation, distinct user ids per key and the bad sequence hint rules). The room implementation in `apps/worker/src/index.ts` was not read, and the tests were not run here.

### REL-2674 League room test harness

- **Parent / sub-features:** SOC-2401 area 21.
- **What it does:** The test file runs the room against an in memory store with a switch that fails writes.
- **Rules and edge cases:**
  - 1. The store is a map with get, put and delete and a write counter.
  - 2. A switch makes every put throw so rollback can be tested.
  - 3. The room is built with a fixed clock so time is repeatable.
  - 4. Signed requests use a real generated signer and a unique nonce per envelope.
  - 5. The test never touches a network or a real storage service.
  - 6. The room is reached through fetch with plain Request objects.
  - 7. The file has four groups: the room, the worker routing, register key identity and the bad sequence hint.
  - 8. A new room rule adds a test in this file first.
- **Data:** the league room state in worker storage.
- **API and events:** the room routes init, mutate and state, with the status codes in the rules.
- **UI:** none.
- **Repo placement:** `apps/worker/tests/league-room.test.ts`:`:1` to `:75`.
- **Dependencies:** REL-2674.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists and passes in the repo suite, `[unverified]` as a run was not made here.
- **Test plan:** the named test in this file; a mutation check that removes the guard and fails the test; a repeat run.
- **Sources:** `apps/worker/tests/league-room.test.ts`:`:1` to `:75`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Messages are codes, and the screen translates them.

### REL-2675 Init and routes

- **Parent / sub-features:** REL-2674.
- **What it does:** A room starts once and answers only known routes.
- **Rules and edge cases:**
  - 1. Init answers 201 the first time and 409 the second time.
  - 2. Init ignores any players smuggled in the body and starts with none and round 0.
  - 3. An invalid init body and a body that is not JSON answer 400.
  - 4. State before init answers 404 and unknown routes answer 404.
  - 5. An oversized body answers 413 before it is parsed.
  - 6. These tests are the baseline for the room contract.
  - 7. Any change to a status code needs a spec change first.
  - 8. A test list asserts the five status codes.
- **Data:** the league room state in worker storage.
- **API and events:** the room routes init, mutate and state, with the status codes in the rules.
- **UI:** none.
- **Repo placement:** `apps/worker/tests/league-room.test.ts`:`:76` to `:130` and `:312` to `:320`.
- **Dependencies:** REL-2674.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists and passes in the repo suite, `[unverified]` as a run was not made here.
- **Test plan:** the named test in this file; a mutation check that removes the guard and fails the test; a repeat run.
- **Sources:** `apps/worker/tests/league-room.test.ts`:`:76` to `:130` and `:312` to `:320`.
- **Baseline:** `[x]` tests exist.
- **Arabic and RTL:** Messages are codes, and the screen translates them.

### REL-2676 Signed mutations and replay

- **Parent / sub-features:** REL-2674.
- **What it does:** Only a valid signed envelope changes state, once.
- **Rules and edge cases:**
  - 1. A signed join answers 200 with the effect joined and exactly one storage write.
  - 2. A bad signature answers 401 with the code bad signature and writes nothing.
  - 3. A garbage envelope answers 400 and writes nothing.
  - 4. A repeated nonce answers 400 with the code replayed nonce.
  - 5. Eight concurrent identical envelopes give one 200 and seven refusals.
  - 6. Two concurrent envelopes that reuse a sequence number with different nonces give at most one success.
  - 7. The final state holds one member and one accepted mutation.
  - 8. The tests assert these codes and counts.
- **Data:** the league room state in worker storage.
- **API and events:** the room routes init, mutate and state, with the status codes in the rules.
- **UI:** none.
- **Repo placement:** `apps/worker/tests/league-room.test.ts`:`:131` to `:211`.
- **Dependencies:** REL-2674.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists and passes in the repo suite, `[unverified]` as a run was not made here.
- **Test plan:** the named test in this file; a mutation check that removes the guard and fails the test; a repeat run.
- **Sources:** `apps/worker/tests/league-room.test.ts`:`:131` to `:211`.
- **Baseline:** `[x]` tests exist.
- **Arabic and RTL:** Messages are codes, and the screen translates them.

### REL-2677 Storage failure and restart

- **Parent / sub-features:** REL-2674.
- **What it does:** A failed write leaves no trace, and state survives a restart.
- **Rules and edge cases:**
  - 1. When a write fails the answer is 503 and the stored authority is unchanged.
  - 2. Memory also stays unchanged, so a retry of the same request answers 200.
  - 3. A new room instance recovers the stored state and lists the same member.
  - 4. A corrupt stored blob is ignored and the room answers 404 for state.
  - 5. The room never serves a blob it cannot parse.
  - 6. Recovery needs no manual step.
  - 7. The tests assert byte equality of the stored text before and after a failed write.
  - 8. A test list asserts 503, then 200 on retry.
- **Data:** the league room state in worker storage.
- **API and events:** the room routes init, mutate and state, with the status codes in the rules.
- **UI:** none.
- **Repo placement:** `apps/worker/tests/league-room.test.ts`:`:212` to `:251`.
- **Dependencies:** REL-2674.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists and passes in the repo suite, `[unverified]` as a run was not made here.
- **Test plan:** the named test in this file; a mutation check that removes the guard and fails the test; a repeat run.
- **Sources:** `apps/worker/tests/league-room.test.ts`:`:212` to `:251`.
- **Baseline:** `[x]` tests exist.
- **Arabic and RTL:** Messages are codes, and the screen translates them.

### REL-2678 The public view hides answers and keeps timing honest

- **Parent / sub-features:** REL-2674.
- **What it does:** The state view never leaks answers and timing flags never change points.
- **Rules and edge cases:**
  - 1. The public view never contains an accepted answer, a guess or a prompt answer key, and shows only a prompt count.
  - 2. Advisory timing flags are codes such as faster than reading.
  - 3. Flags never change any player's points, which stay 0 in the test.
  - 4. Duel timing comes from the room's own clock and not from the request, so elapsed time is exact in the test.
  - 5. The room stamps the time and the client cannot choose it.
  - 6. No flag is shown as a penalty or a rank.
  - 7. The screen shows flags to the owner only, `proposal`.
  - 8. The tests assert the absence of the secret text and the 0 points.
- **Data:** the league room state in worker storage.
- **API and events:** the room routes init, mutate and state, with the status codes in the rules.
- **UI:** none.
- **Repo placement:** `apps/worker/tests/league-room.test.ts`:`:252` to `:351`.
- **Dependencies:** REL-2674.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists and passes in the repo suite, `[unverified]` as a run was not made here.
- **Test plan:** the named test in this file; a mutation check that removes the guard and fails the test; a repeat run.
- **Sources:** `apps/worker/tests/league-room.test.ts`:`:252` to `:351`.
- **Baseline:** `[x]` tests exist, the owner only rule `[ ]`.
- **Arabic and RTL:** Messages are codes, and the screen translates them.

### REL-2679 Worker routing, flag and sequence hint

- **Parent / sub-features:** REL-2674.
- **What it does:** Leagues are off unless the flag is exactly true, and a stale sender is told the last sequence only when the signature is real.
- **Rules and edge cases:**
  - 1. By default every league route answers 503 with enabled false.
  - 2. Only the exact text true turns leagues on, and the values 1, TRUE, yes, space true and empty keep them off.
  - 3. A missing room binding also answers 503.
  - 4. League creation checks the id, title and a real season date, and a wrong method answers 405.
  - 5. Rooms with different league ids are isolated and a mismatch answers 400 with the code league mismatch.
  - 6. A stale but correctly signed sender gets bad sequence with the last accepted sequence.
  - 7. A forged signature gets bad sequence with no sequence number, and other codes never carry the hint.
  - 8. Distinct device keys give distinct user ids.
- **Data:** the league room state in worker storage.
- **API and events:** the room routes init, mutate and state, with the status codes in the rules.
- **UI:** none.
- **Repo placement:** `apps/worker/tests/league-room.test.ts`:`:352` to `:554`.
- **Dependencies:** REL-2674.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists and passes in the repo suite, `[unverified]` as a run was not made here.
- **Test plan:** the named test in this file; a mutation check that removes the guard and fails the test; a repeat run.
- **Sources:** `apps/worker/tests/league-room.test.ts`:`:352` to `:554`.
- **Baseline:** `[x]` tests exist.
- **Arabic and RTL:** Messages are codes, and the screen translates them.
