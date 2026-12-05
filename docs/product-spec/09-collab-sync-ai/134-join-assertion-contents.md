# 09.134 Join assertion contents

**Status:** reachable - `packages/core/src/identity-crypto.ts` exists and the import graph reaches it; `packages/core/tests/identity-crypto.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab by reading packages/core/src/identity-crypto.ts (joinAssertionPayload, JOIN_ASSERTION_MAX_TTL_MS, verifyIdentityPayload) and the join codes in apps/worker/src/study-room.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1370 What a join assertion says

- **Parent / sub-features:** parent COL-010, children COL-1370.1 to COL-1370.2
- **What it does:** Pins the text a member signs to join a room.
- **Rules and edge cases:**
  1. The text is five parts joined by a pipe: lh-join:v1, host, room, expiry, unique id.
  2. The host binds the assertion to one worker address.
  3. The room binds it to one room.
  4. The expiry is a number and the unique id keeps each assertion single use.
  5. A change in any part changes the text, so the old signature no longer matches.
  6. A test asserts that changing the room changes the payload.
- **Data:** none.
- **API and events:** joinAssertionPayload.
- **UI:** none.
- **Repo placement:** `packages/core/src/identity-crypto.ts`
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Five parts.
  - [ ] Room bound.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] identity-crypto.ts joinAssertionPayload builds this text.
- **Arabic and RTL:** None.

### COL-1371 One room only

- **Parent / sub-features:** parent COL-1370, children COL-1371.1 to COL-1371.2
- **What it does:** States that an assertion cannot move between rooms.
- **Rules and edge cases:**
  1. The room id is inside the signed text.
  2. An assertion made for room A fails for room B.
  3. Room ids cannot hold a pipe, since the id pattern allows only letters, digits, underscore and hyphen.
  4. That keeps the parts unambiguous.
  5. A member who wants two rooms signs two assertions.
  6. A test asserts that a pipe in a room id cannot occur.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/identity-crypto.ts`
- **Dependencies:** COL-1370
- **Acceptance:**
  - [ ] Room bound.
  - [ ] No pipe.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] payload holds the room; the id pattern is in validation.ts.
- **Arabic and RTL:** None.

### COL-1372 Five minute life

- **Parent / sub-features:** parent COL-1370, children COL-1372.1 to COL-1372.2
- **What it does:** Pins how long an assertion may live.
- **Rules and edge cases:**
  1. JOIN_ASSERTION_MAX_TTL_MS is 5 minutes.
  2. It is measured from the verifier's clock, not the member's.
  3. An expiry further away than that is not accepted.
  4. A member whose device clock is far off should not be able to claim a longer life.
  5. The member sees a join failure and must retry.
  6. A test asserts the constant equals 300,000.
- **Data:** none.
- **API and events:** the exp part of the payload.
- **UI:** a retry prompt on failure.
- **Repo placement:** `packages/core/src/identity-crypto.ts`
- **Dependencies:** COL-1370
- **Acceptance:**
  - [ ] 5 minutes.
  - [ ] Server clock.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the constant exists; the check that uses it is in the worker.
- **Arabic and RTL:** Prompt is translated.

### COL-1373 Single use id

- **Parent / sub-features:** parent COL-1370, children COL-1373.1 to COL-1373.2
- **What it does:** States how a replay is stopped.
- **Rules and edge cases:**
  1. Each assertion carries a unique id.
  2. The worker remembers used ids, up to 1,000 of them.
  3. A second join with the same id is refused with the replayed code.
  4. The oldest ids are dropped past 1,000.
  5. A dropped id cannot be replayed in practice, since the expiry is only 5 minutes.
  6. A test asserts a repeated id is refused.
- **Data:** none.
- **API and events:** close code 1008 with the reason replayed.
- **UI:** a message to try again.
- **Repo placement:** `apps/worker/src/study-room.ts`
- **Dependencies:** COL-1370
- **Acceptance:**
  - [ ] Replay refused.
  - [ ] 1,000 kept.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] study-room.ts persists jtis with MAX_REMEMBERED_JTIS 1000.
- **Arabic and RTL:** Message is translated.

### COL-1374 Host binding

- **Parent / sub-features:** parent COL-1370, children COL-1374.1 to COL-1374.2
- **What it does:** States why the host is signed.
- **Rules and edge cases:**
  1. The host is part of the signed text.
  2. An assertion made for one worker does not work on another.
  3. A hostile worker cannot reuse a member's assertion elsewhere.
  4. The audience_unconfigured code means the worker has no host to compare.
  5. A member sees a join failure, not the reason text.
  6. A test asserts that a different host fails.
- **Data:** none.
- **API and events:** close code 1008.
- **UI:** a join failed message.
- **Repo placement:** `packages/core/src/identity-crypto.ts`
- **Dependencies:** COL-1370
- **Acceptance:**
  - [ ] Host bound.
  - [ ] Unconfigured refused.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] payload holds the host; the code names exist in study-room.ts.
- **Arabic and RTL:** Message is translated.

### COL-1375 Joining with a bad signature

- **Parent / sub-features:** parent COL-1370, children COL-1375.1 to COL-1375.2
- **What it does:** States the failure for a wrong signature.
- **Rules and edge cases:**
  1. A signature that does not verify gives invalid_assertion.
  2. verifyIdentityPayload returns false for any error, including a bad key or bad base64.
  3. It never throws for bad input.
  4. The member's registered key decides the result.
  5. A member with no registered key gets register_required.
  6. A test asserts that a malformed signature returns false.
- **Data:** none.
- **API and events:** close code 1008.
- **UI:** a prompt to register.
- **Repo placement:** `packages/core/src/identity-crypto.ts`
- **Dependencies:** COL-1370
- **Acceptance:**
  - [ ] False on error.
  - [ ] No throw.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] verifyIdentityPayload catches all errors and returns false.
- **Arabic and RTL:** Prompt is translated.
