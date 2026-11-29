# 21.30 The league flush engine

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/leagues/remote-client.ts` (168 lines, header and exports read): marked INACTIVE GROUNDWORK; it ties the offline sync queue to a signer and a transport with everything environmental injected (clock, nonce source, transport, signer) and never touches storage, taking a queue and a sequence tracker and returning new ones; per due lane head a flush reserves the next sequence number, signs a fresh envelope with a fresh timestamp and nonce, sends, translates the reply into a `SendOutcome`, and on bad_seq adopts the authority's last accepted sequence when the reply carries it; `SeqTracker` (line 33), `createSeqTracker`, `peekSeq`, `reserveSeq`, `adoptAuthoritySeq` (line 57), `TransportReply`, `FlushDeps`, `FlushResult`, `outcomeFromReply` (line 106). The header notes signatures prove the holder of a device key authored the message and not that the person answered without help, and cites `docs/leagues-remote-threat-model.md`, which was not opened. Because the code is inactive groundwork, every feature here is a proposal for when it is switched on.

### SOC-2437 Flush only what is due

- **Parent / sub-features:** SOC-2407 area 21.
- **What it does:** A flush sends the head of each lane whose time has come, and nothing else.
- **Rules and edge cases:**
  - 1. 1. Only a lane head whose next attempt time has passed is sent.
  - 2. 2. A lane is sent strictly in order, so a later item waits for its head.
  - 3. 3. Other lanes are sent in the same flush.
  - 4. 4. A flush returns a new queue and a new tracker, and does not mutate the inputs.
  - 5. 5. The caller saves both after the flush.
  - 6. 6. A flush with nothing due returns the inputs and the next wake time.
  - 7. 7. A flush has a cap on items per run, `proposal` 20.
  - 8. 8. A test queues a due head, a not-due head and a waiting second item and asserts only the due head is sent.
- **Data:** the queue and the sequence tracker.
- **API and events:** the league authority route `[unverified]`.
- **UI:** none.
- **Repo placement:** `packages/core/src/leagues/remote-client.ts`.
- **Dependencies:** SOC-2407.
- **Acceptance:**
  - [ ] Only due heads are sent.
  - [ ] Inputs are not mutated.
- **Test plan:** a due-head test; a no-mutation test; a nothing-due test.
- **Sources:** `packages/core/src/leagues/remote-client.ts:1` to `:24`.
- **Baseline:** `[~]` inactive groundwork, so the engine exists and is not wired.
- **Arabic and RTL:** Not applicable.

### SOC-2438 A sequence number per league

- **Parent / sub-features:** SOC-2437.
- **What it does:** Each league has its own rising sequence for this signer.
- **Rules and edge cases:**
  - 1. 1. `reserveSeq` takes the next number for one league id.
  - 2. 2. `peekSeq` reads without reserving.
  - 3. 3. Numbers rise by one per reservation.
  - 4. 4. A failed send does not give a number back, so numbers are not reused for a different message, `[unverified]`.
  - 5. 5. A tracker is keyed by league id.
  - 6. 6. A fresh tracker starts at the first number.
  - 7. 7. The tracker is saved with the queue.
  - 8. 8. A test reserves three numbers for one league and one for another and asserts independence.
- **Data:** the tracker.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/leagues/remote-client.ts:33`.
- **Dependencies:** SOC-2437.
- **Acceptance:**
  - [ ] Numbers are per league.
  - [ ] Peek does not reserve.
- **Test plan:** a reserve test; a peek test; a two-league test.
- **Sources:** `packages/core/src/leagues/remote-client.ts:33` to `:57`.
- **Baseline:** `[x]` exists, reuse rule `[unverified]`.
- **Arabic and RTL:** Not applicable.

### SOC-2439 A fresh envelope on every try

- **Parent / sub-features:** SOC-2437.
- **What it does:** Each retry is signed anew so a long wait cannot make it stale or a replay.
- **Rules and edge cases:**
  - 1. 1. Every send signs a new envelope with a new timestamp and nonce.
  - 2. 2. The nonce comes from an injected source.
  - 3. 3. The clock comes from an injected source.
  - 4. 4. A retry after a long backoff is therefore not rejected as stale.
  - 5. 5. A retry never reuses a nonce.
  - 6. 6. Signing uses the device key and never leaves the device.
  - 7. 7. The key is never logged.
  - 8. 8. A test retries after ten minutes with a fake clock and asserts a new nonce and time.
- **Data:** the device key, held by the signer.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/leagues/remote-client.ts:1`.
- **Dependencies:** SOC-2437.
- **Acceptance:**
  - [ ] Each retry has a new nonce.
  - [ ] The key is not logged.
- **Test plan:** a fresh-nonce test; a clock test; a no-log test.
- **Sources:** `packages/core/src/leagues/remote-client.ts:8` to `:16`.
- **Baseline:** `[x]` described, wiring `[ ]`.
- **Arabic and RTL:** Not applicable.

### SOC-2440 Adopting the authority's sequence

- **Parent / sub-features:** SOC-2437.
- **What it does:** A bad_seq reply that carries the last accepted number lets the next try land.
- **Rules and edge cases:**
  - 1. 1. On bad_seq with a carried number the tracker adopts it for this signer.
  - 2. 2. Without a carried number nothing is adopted.
  - 3. 3. The adopted number is never lower than what the device had, `[unverified]` rule.
  - 4. 4. The queued items are signed with the new numbers on the next flush.
  - 5. 5. The learner is told once that a league was refreshed.
  - 6. 6. Adoption is per league.
  - 7. 7. Adoption is logged by count, not by value.
  - 8. 8. A test returns bad_seq with a number and asserts the next send uses the following number.
- **Data:** the tracker.
- **API and events:** none.
- **UI:** a refreshed message.
- **Repo placement:** `packages/core/src/leagues/remote-client.ts:57`.
- **Dependencies:** SOC-2437.
- **Acceptance:**
  - [ ] A carried number is adopted.
  - [ ] No number means no change.
- **Test plan:** a carried-number test; a none test; a per-league test.
- **Sources:** `packages/core/src/leagues/remote-client.ts:57`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The message is bilingual.

### SOC-2441 Translating a reply

- **Parent / sub-features:** SOC-2437.
- **What it does:** Each transport reply becomes one of three outcomes for the queue.
- **Rules and edge cases:**
  - 1. 1. `outcomeFromReply` turns a reply into accepted, rejected with a code, or a transport error.
  - 2. 2. A reply that is not understood is a transport error, so it retries.
  - 3. 3. The classification in 21.25 then decides permanent, transient or resync.
  - 4. 4. A reply body is read as untrusted data with a size cap.
  - 5. 5. A reply never changes local state except through the queue and tracker.
  - 6. 6. A code in a reply is shown in words, not as raw text.
  - 7. 7. The function is pure.
  - 8. 8. A test passes an accepted reply, a rejected reply, and junk, and asserts three outcomes.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/leagues/remote-client.ts:106`.
- **Dependencies:** SOC-2437, SOC-2409.
- **Acceptance:**
  - [ ] Junk is a transport error.
  - [ ] Replies are untrusted.
- **Test plan:** a three-outcome test; a junk test; a size test.
- **Sources:** `packages/core/src/leagues/remote-client.ts:68` and `:106`.
- **Baseline:** `[x]` exists, size cap `[unverified]`.
- **Arabic and RTL:** Words for codes are bilingual.

### SOC-2442 What a signature does not prove

- **Parent / sub-features:** SOC-2437.
- **What it does:** The product never claims a signed result was earned without help.
- **Rules and edge cases:**
  - 1. 1. A signature shows the holder of a device key wrote the message.
  - 2. 2. It does not show the person answered alone.
  - 3. 3. No screen calls a remote result verified.
  - 4. 4. A remote league is labelled self-reported, like a recap.
  - 5. 5. No reward of value depends on a remote result.
  - 6. 6. The help says this in plain words.
  - 7. 7. The threat model document is linked from the help, `[unverified]` path.
  - 8. 8. A test scans league strings for the word verified and asserts none.
- **Data:** none.
- **API and events:** none.
- **UI:** a help line.
- **Repo placement:** `packages/core/src/leagues/remote-client.ts:18`.
- **Dependencies:** SOC-2437.
- **Acceptance:**
  - [ ] No verified claim exists.
  - [ ] The help is shown.
- **Test plan:** a string-scan test; a help test; a reward test.
- **Sources:** `packages/core/src/leagues/remote-client.ts:18` to `:20`.
- **Baseline:** `[x]` stated in the header.
- **Arabic and RTL:** The help is bilingual.
