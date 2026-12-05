# 09.126 Room join refusal messages

**Status:** reachable - `packages/core/src/identity-crypto.ts` exists and the import graph reaches it; `packages/core/tests/identity-crypto.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab by reading apps/worker/src/study-room.ts (resolveJoinIdentity, reject) and JOIN_ASSERTION_MAX_TTL_MS in packages/core/src/identity-crypto.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. The server refuses with a code; these entries specify what the client says.

### COL-1290 Message for a malformed assertion

- **Parent / sub-features:** parent COL-081, children COL-1290.1 to COL-1290.2
- **What it does:** Tells the joiner why a join assertion was refused as invalid_assertion.
- **Rules and edge cases:**
  1. The server refuses with `invalid_assertion` when the key is longer than 512 characters or the signature is longer than 256.
  2. It refuses when key or signature is not base64 text.
  3. It refuses when the unique id is not 8 to 64 characters of letters, digits, underscore or hyphen.
  4. It refuses when expiry is not a whole number, is already past, or is more than JOIN_ASSERTION_MAX_TTL_MS (5 minutes) ahead.
  5. It also uses the same code when the signature does not verify, so the client cannot tell which check failed.
  6. A test asserts that a 6 minute expiry returns `invalid_assertion`.
- **Data:** none.
- **API and events:** close code 1008 with `invalid_assertion`.
- **UI:** a plain join failed note with a retry button.
- **Repo placement:** `apps/worker/src/study-room.ts`
- **Dependencies:** COL-081
- **Acceptance:**
  - [ ] All five shape checks covered.
  - [ ] Same code for a bad signature.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] study-room.ts runs these checks; the client message is not built.
- **Arabic and RTL:** Note text is translated.

### COL-1291 Message for server setup refusals

- **Parent / sub-features:** parent COL-081, children COL-1291.1 to COL-1291.2
- **What it does:** Separates refusals the joiner cannot fix.
- **Rules and edge cases:**
  1. `audience_unconfigured` means the worker has no EXPECTED_HOST set.
  2. `identity_unavailable` means the identity lookup could not answer.
  3. Neither code means the joiner did something wrong.
  4. The client offers retry for `identity_unavailable` after 5 seconds (proposal) and no retry for `audience_unconfigured`.
  5. Both notes tell the joiner to ask the host, without server detail.
  6. A test asserts that `audience_unconfigured` shows no retry.
- **Data:** none.
- **API and events:** close code 1008 with the two codes.
- **UI:** a not your fault note.
- **Repo placement:** `apps/worker/src/study-room.ts`
- **Dependencies:** COL-081
- **Acceptance:**
  - [ ] No retry on setup error.
  - [ ] Retry on lookup error.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] study-room.ts returns both codes; no client message exists.
- **Arabic and RTL:** Note text is translated.

### COL-1292 Message for an unregistered key

- **Parent / sub-features:** parent COL-081, children COL-1292.1 to COL-1292.2
- **What it does:** Guides a joiner whose key is not registered.
- **Rules and edge cases:**
  1. `register_required` means the signature verified but the key is not in the registry.
  2. The note offers the registration step and keeps the room code.
  3. After registration the joiner needs a fresh assertion, because the old unique id is spent.
  4. The note never shows the key.
  5. Joining as anonymous stays available if the host allows it.
  6. A test asserts that the note does not contain the key.
- **Data:** none.
- **API and events:** close code 1008 with `register_required`.
- **UI:** a register prompt.
- **Repo placement:** `apps/worker/src/study-room.ts`
- **Dependencies:** COL-081
- **Acceptance:**
  - [ ] Prompt shown.
  - [ ] Fresh assertion needed.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] study-room.ts returns the code; no prompt exists.
- **Arabic and RTL:** Prompt text is translated.

### COL-1293 Message for replayed and busy

- **Parent / sub-features:** parent COL-081, children COL-1293.1 to COL-1293.2
- **What it does:** Explains two refusals that come from the used id store.
- **Rules and edge cases:**
  1. `replayed` means the unique id was already seen and has not yet expired.
  2. `busy` means the store holds MAX_REMEMBERED_JTIS (1,000) unexpired ids.
  3. The store drops entries whose expiry has passed before checking.
  4. A refused assertion still spends its id, so the client must make a new assertion to retry.
  5. The client retries `busy` after 10 seconds (proposal) with a new assertion.
  6. A test asserts that a refused assertion cannot be reused.
- **Data:** none; `jtis` in durable storage.
- **API and events:** close code 1008 with `replayed` or `busy`.
- **UI:** a retry note.
- **Repo placement:** `apps/worker/src/study-room.ts`
- **Dependencies:** COL-081
- **Acceptance:**
  - [ ] Spent on refusal.
  - [ ] Busy retried.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] study-room.ts stores jtis, prunes expired ones and spends the id even when refused.
- **Arabic and RTL:** Note text is translated.

### COL-1294 Message for already joined and room full

- **Parent / sub-features:** parent COL-081, children COL-1294.1 to COL-1294.2
- **What it does:** Explains refusals that depend on who is in the room.
- **Rules and edge cases:**
  1. `already_joined` means another socket already holds the same verified participant id; the old socket stays.
  2. `room_full` means ROOM_MAX_PARTICIPANTS (50) is reached.
  3. The `already_joined` note suggests closing the other tab.
  4. The `room_full` note shows when the host can free a place.
  5. A join attempt on a socket that already has a participant id is ignored with no message.
  6. A test asserts that a second socket cannot replace the first.
- **Data:** none.
- **API and events:** close code 1008 with the two codes.
- **UI:** two plain notes.
- **Repo placement:** `apps/worker/src/study-room.ts`
- **Dependencies:** COL-081, COL-1091
- **Acceptance:**
  - [ ] Old socket stays.
  - [ ] Full note shown.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] study-room.ts enforces both and ignores a second join on one socket.
- **Arabic and RTL:** Note text is translated.

### COL-1295 Anonymous join display

- **Parent / sub-features:** parent COL-081, children COL-1295.1 to COL-1295.2
- **What it does:** Shows what an anonymous join looks like.
- **Rules and edge cases:**
  1. A join without an assertion gets a server chosen id of anon_ plus 16 hex characters.
  2. The client cannot choose the id and cannot replace another participant.
  3. The participant has verified set to false.
  4. Other members see an unverified mark next to the alias.
  5. The alias is still checked by parseJoinParticipant.
  6. A test asserts that a client id in the join body is ignored.
- **Data:** none.
- **API and events:** state message with `verified` false.
- **UI:** an unverified mark.
- **Repo placement:** `apps/worker/src/study-room.ts`
- **Dependencies:** COL-081
- **Acceptance:**
  - [ ] Id server made.
  - [ ] Mark shown.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] study-room.ts makes the anon id and sets verified; the mark is not built.
- **Arabic and RTL:** The mark has a translated label.
