# 74.2 Session core and errors (AS BUILT)

Header: read at `origin/main` `26a792f0`. Files: `packages/core/src/local-sync/session.ts` (326 lines), `errors.ts` (107). Nothing was run.

### LSA-201 The session state machine

- **Status:** AS BUILT.
- **Parent / sub-features:** LSA. Intent in folder 26 (LSYN). Siblings LSA-202, LSA-203.
- **What it does:** `SyncSession` is one transfer with a peer, as a pure state machine with events and exactly one terminal record.
- **Rules and edge cases:**
  1. States: `connecting`, `connected`, `exchanging`, `merging`, `done`, `failed`. A new session starts in `connecting`.
  2. Legal moves: connecting to connected or failed; connected to exchanging or failed; exchanging to merging or failed; merging to done or failed; done and failed have none. Any other move throws `SessionStateError` with message `session: illegal transition A -> B`.
  3. Every move emits `state_change {sessionId, state, previous}`. `addProgress` is legal only in `exchanging`, adds to `bytesIn` and `bytesOut`, and emits cumulative `progress`.
  4. `ackChunk(index)` stores `lastAckedChunk`; a negative or non-integer index throws.
  5. `complete(counts)` moves to `done` and emits `done` with `inserted, updated, tombstoned, cardsToReplay, bytesIn, bytesOut`.
  6. `fail(code, message?)` on a terminal session does nothing; otherwise it stores `lastError {code, message}`, moves to `failed` and emits `failed {sessionId, code}`.
  7. `cancel()` is `fail('cancelled')`; `cancelled` is true only for a failed session whose code is `cancelled`.
  8. The recorder gets exactly one `SyncSessionRecord` (id, peerId, transport, role `host|guest`, state `done|failed`, startedAt, endedAt, bytesIn, bytesOut, lastAckedChunk, lastError), written when the terminal state is entered, never earlier, never twice.
  9. `abandonIfStale(now)` closes a non-terminal session as `failed(abandoned)` when `now - lastActivityAt > SESSION_MAX_AGE_MS` (24 hours, strictly greater). Progress, ack and any move reset the clock. A terminal session returns false.
  10. The failure codes a session can carry are transport codes, the 7 wire codes and the two local ones `already_active` and `abandoned`.
- **Data:** `SyncSessionRecord` is the shape of the future `sync_sessions` row; the table is NOT BUILT (LSA-405).
- **API and events:** `onEvent(listener)` returns an unsubscribe function; the four event types above.
- **UI:** none yet; the panel reads snapshots only after #489 merges.
- **Repo placement:** `packages/core/src/local-sync/session.ts`; tests `packages/core/tests/local-sync-session.test.ts`.
- **Dependencies:** `./protocol` (wire codes), share-channels transport error codes.
- **Acceptance:**
  - [x] The happy path emits `state_change` in order (test "walks the happy path and emits state_change in order").
  - [x] Illegal moves throw (test "rejects illegal transitions").
  - [x] One record on success, failure and cancel (tests "records exactly once on success, with bytes and counts", "records exactly once on failure, with the code and message", "records exactly once on cancel, immediately").
  - [x] Progress is cumulative and only during exchange (test "emits cumulative progress during exchange only").
  - [x] A stale session closes as `abandoned`, a fresh one is left alone (test "closes a stale session as failed(abandoned) and leaves a fresh one alone").
- **Test plan:** nine `it` blocks in `local-sync-session.test.ts`.
- **Sources:** repo, `session.ts` read in full.
- **Baseline:** [x].
- **Arabic and RTL:** not applicable, no user-facing text; codes are English identifiers the UI maps (LSA-204).

### LSA-202 The session registry

- **Status:** AS BUILT.
- **Parent / sub-features:** LSA. Intent in folder 26 (LSYN).
- **What it does:** Keeps at most one live session per peer.
- **Rules and edge cases:**
  1. `tryStart(session)` returns `{ok:false, code:'already_active'}` when the same `peerId` has a non-terminal session; otherwise it registers and returns `{ok:true}`.
  2. The slot frees itself on the `done` or `failed` state change, only if the registered session is still the one that ended.
  3. `activeFor(peerId)` returns the live session or null, never a terminal one.
  4. `sweepStale(now?)` runs `abandonIfStale` on every registered session and returns how many it closed.
  5. A refused session is not registered and its own state is untouched; the caller decides what to do with it.
- **Data:** in-memory map keyed by peer id.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `session.ts`; tests in `local-sync-session.test.ts`.
- **Dependencies:** LSA-201.
- **Acceptance:**
  - [x] A duplicate is refused and the slot frees at the terminal state (test "refuses a duplicate with already_active and frees the slot at the terminal state").
  - [x] The sweep closes only stale sessions (test "sweepStale abandons only the stale sessions in a registry").
  - [x] A timer in core runs the sweep on a fixed interval, and stops cleanly (tests in `local-sync-stale-sweep.test.ts`, fake timers).
- **Test plan:** the two tests above, plus the timer tests in `local-sync-stale-sweep.test.ts`.
- **Sources:** repo, `session.ts`, `stale-sweep.ts`.
- **Baseline:** [x]. The timer module `stale-sweep.ts` exists in core, but nothing starts it in the server yet: until it is wired in, a stale session is only closed when someone sweeps.
- **Arabic and RTL:** not applicable.

### LSA-203 The error catalog

- **Status:** AS BUILT.
- **Parent / sub-features:** LSA. Intent in folder 26 (LSYN).
- **What it does:** One catalog of every code a session can fail with, with a retry policy and a failure stage per code.
- **Rules and edge cases:**
  1. `LOCAL_SYNC_ERROR_CODES` is exactly: `pair_revoked`, `already_active`, `encryption`, `permission_denied`, `peer_left`, `unsupported_version`, `transport_unavailable`, `abandoned`.
  2. `LocalSessionErrorCode` is the union of the 9 transport codes (`network, http, invalid-manifest, checksum-mismatch, unauthorized, not-found, timeout, host-refused, too-large`), the 7 wire codes and the 8 local codes. `isLocalSessionErrorCode` accepts only members.
  3. `retryPolicyFor`: `network` and `timeout` are `retry`; `peer_left` is `after-resolve` (retry only after the peer is found again); every other code is `never`.
  4. `failureStageFor`: `unauthorized, bad_auth, pair_revoked, permission_denied, encryption` give `authenticate`; `network, timeout, http, host-refused, transport_unavailable, peer_left, unsupported_version, version_mismatch, already_active, busy` give `connect`; everything else gives `transfer`. It never returns `merge`; the merge stage is set only by LSA-402.
- **Data:** string unions only.
- **API and events:** none.
- **UI:** the failure stage is the plain word the panel shows.
- **Repo placement:** `packages/core/src/local-sync/errors.ts`; tests `local-sync-errors.test.ts`.
- **Dependencies:** `./protocol`, share-channels transport types.
- **Acceptance:**
  - [x] The local list is exact (test "lists exactly the local additions from LSYN-009 rule 2").
  - [x] Every code has a policy and a non-merge stage (test "gives every code a retry policy and a non-merge stage").
  - [x] Only network and timeout retry, `peer_left` after resolve (test "retries only network and timeout, and peer_left after a fresh resolve (rule 3)").
- **Test plan:** five `it` blocks in `local-sync-errors.test.ts`.
- **Sources:** repo, `errors.ts` read in full.
- **Baseline:** [x].
- **Arabic and RTL:** the UI maps stage and code to localized copy; the catalog stays English.
