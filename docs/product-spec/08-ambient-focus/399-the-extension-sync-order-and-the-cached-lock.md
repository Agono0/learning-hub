# 08.399 Ambient focus: the extension sync order and the cached lock

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The decision flow is `runSync`, `fromLoopback`, `fromVerifiedFallback` and `cachedLockUntil` in `apps/extension/src/sync.ts`, the stored shape is in `apps/extension/src/state.ts`, and the tests are `apps/extension/tests/sync.test.ts` and `state.test.ts`. The signed proof the fallback checks is AMB-39300, and the pairing token turnover is AMB-39302. This entry is about what the extension does with the answers.

### AMB-39900 Which source wins, and which one is trusted

- **Parent / sub-features:** child of AMB-39300, children AMB-39900.1 (the order), AMB-39900.2 (the trust), AMB-39900.3 (limits)
- **What it does:** Records the order the extension asks its sources and how much each answer is trusted, and sets how the extension labels it.
- **Rules and edge cases:**
  - 1. The order is the native loopback bridge, then the web fallback with a verified proof, then the cached lock, as `runSync` does.
  - 2. A loopback answer needs the pairing token, and with none stored the loopback is skipped and so is the fallback.
  - 3. A fallback answer is used only when its HMAC proof verifies against a fresh nonce, and an answer that fails is treated as a failed fetch.
  - 4. A loopback answer is not proven, since the token goes to whichever local process owns the port, and the file header says so.
  - 5. The source label on the stored lock is a description and the app never shows it as "secure".
  - 6. A pass that returns after a newer pass began is dropped and never applied.
  - 7. A test returns a bad proof and finds the cached lock decided on.
- **Data:** the stored lock with its source.
- **API and events:** `GET /v1/lock` on the loopback port and `GET /api/focus/max?nonce=`.
- **UI:** none in this entry; the popup is read in a later entry.
- **Repo placement:** `apps/extension/src/sync.ts`.
- **Dependencies:** AMB-39300.
- **Acceptance:**
  - [ ] Order loopback, fallback, cache.
  - [ ] No token skips both network sources.
  - [ ] Bad proof treated as a failed fetch.
  - [ ] Loopback not called secure.
  - [ ] Stale pass dropped.
- **Test plan:** unit with injected deps (bad proof, no token, a stale pass), manual script (stop the native app and watch the fallback).
- **Sources:** `apps/extension/src/sync.ts`, `apps/extension/src/state.ts`.
- **Baseline:** `[x]` `runSync` tries `fromLoopback`, then `fromVerifiedFallback`, then the cache, returns `none` for a stale pass through `isLatest`, and the header comment states that loopback is not authenticated; the loopback answer is the weakest link and the spec keeps that plain, at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-39901 A fetched lock that has already ended

- **Parent / sub-features:** child of AMB-39900, children AMB-39901.1 (the end time), AMB-39901.2 (the rules), AMB-39901.3 (limits)
- **What it does:** Records how a fetched lock turns into blocking rules or into none, and sets the edge where the end has passed.
- **Rules and edge cases:**
  - 1. A fetched lock is saved first, then rules are applied only if it is active, has an end time and the end is later than now.
  - 2. A fetched lock that is active with no end time or a bad end time clears the rules.
  - 3. An inactive answer clears the rules and is saved, so the cache never holds an old active lock after a clean answer.
  - 4. Applying rules replaces all earlier dynamic rules and does not add to them.
  - 5. The extension's clock decides "later than now", and a wrong clock is a stated limit.
  - 6. A lock with no domains applies an empty allowlist, and what that blocks is set by AMB-39100.
  - 7. A test passes an active lock ending one second ago and finds the rules cleared.
- **Data:** the stored lock.
- **API and events:** none new.
- **UI:** none.
- **Repo placement:** `apps/extension/src/sync.ts`.
- **Dependencies:** AMB-39900.
- **Acceptance:**
  - [ ] Saved before applied.
  - [ ] Past end clears.
  - [ ] Bad end clears.
  - [ ] Rules replaced.
  - [ ] Clock limit stated.
- **Test plan:** unit (past end, bad end, no domains), manual script (set the system clock back).
- **Sources:** `apps/extension/src/sync.ts`.
- **Baseline:** `[x]` `runSync` saves the fetched lock, then calls `applyRules` only when `fetched.active`, the end parses and `until > now`, else `clearRules`; the empty allowlist result is not traced in this pass, at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-39902 The cached lock after both sources fail

- **Parent / sub-features:** child of AMB-39900, children AMB-39902.1 (the cache), AMB-39902.2 (the end), AMB-39902.3 (limits)
- **What it does:** Records that a lock is honored from the cache when both sources fail, and sets how long and from which source.
- **Rules and edge cases:**
  - 1. A cached lock from loopback or a verified fallback is honored until its own end time and no longer.
  - 2. A cached lock whose end has passed clears the rules.
  - 3. A cache with no lock clears the rules and returns `none`.
  - 4. A failed fetch never extends a lock, and the cache can only shorten.
  - 5. The cache is read from `chrome.storage.local`, and an entry that does not parse is dropped as no lock.
  - 6. The person is not told that the lock is running from the cache, and the popup is the place to say it.
  - 7. A test fails both sources with an hour left and finds the rules still applied.
- **Data:** `lastKnownLock`.
- **API and events:** none.
- **UI:** none yet.
- **Repo placement:** `apps/extension/src/sync.ts`.
- **Dependencies:** AMB-39901.
- **Acceptance:**
  - [ ] Honored to its own end.
  - [ ] Past end clears.
  - [ ] No cache clears.
  - [ ] Never extended.
  - [ ] Bad entry dropped.
- **Test plan:** unit (hour left, expired, none), manual script (kill the app and the server, reload the extension).
- **Sources:** `apps/extension/src/sync.ts`, `apps/extension/src/state.ts`.
- **Baseline:** `[x]` the cache branch uses `cachedLockUntil` and clears rules when it is null or past, and `parseLock` returns null for a value with no boolean `active`; `[ ]` nothing tells the person the lock is running from the cache, at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-39903 A legacy cache entry that can only shrink

- **Parent / sub-features:** child of AMB-39900, children AMB-39903.1 (the legacy), AMB-39903.2 (the window), AMB-39903.3 (limits)
- **What it does:** Records how an entry written by an older version is honored, and sets the clock rules that keep it from growing.
- **Rules and edge cases:**
  - 1. An entry with no source reads back as `legacy`, as `parseLock` sets it.
  - 2. A legacy entry is honored no longer than its own end and no longer than one hard cap (`MAX_LOCK_HORIZON_MS`) from when this version first saw it.
  - 3. The first sight time is saved once and never moves, so the window cannot slide.
  - 4. A first sight time in the future is clamped to now, so the window never reaches past now plus the cap.
  - 5. A first sight time that does not parse counts as now.
  - 6. A legacy entry is never relabeled as verified.
  - 7. A test saves a legacy lock ending in ten days and finds it honored for the cap only.
- **Data:** `migratedAt` on the stored lock.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/extension/src/sync.ts` and `apps/extension/src/state.ts`.
- **Dependencies:** AMB-39902.
- **Acceptance:**
  - [ ] Legacy read back.
  - [ ] Capped at the horizon.
  - [ ] First sight saved once.
  - [ ] Future first sight clamped.
  - [ ] Never relabeled.
- **Test plan:** unit (ten days, a future first sight, a bad first sight), manual script (edit storage by hand).
- **Sources:** `apps/extension/src/sync.ts`, `apps/extension/src/state.ts`.
- **Baseline:** `[x]` `cachedLockUntil` takes `Math.min(end, from + MAX_LOCK_HORIZON_MS)` with `from` clamped to now, and `runSync` saves `migratedAt` on first sight; the horizon is the hard cap in minutes times 60000, which the repo names `MAX_FOCUS_HARD_CAP_MINUTES`, and its value was not read in this pass, at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-39904 Limits of the extension sync

- **Parent / sub-features:** child of AMB-39900, children AMB-39904.1 (the limits), AMB-39904.2 (the network), AMB-39904.3 (checks)
- **What it does:** Holds the limits of the sync and the fixed values in it.
- **Rules and edge cases:**
  - 1. A response over 64 KB, by header or by bytes read, is dropped as no answer.
  - 2. Each fetch has 5 seconds for headers and body together, and a stalled body is cancelled.
  - 3. The fallback address is fixed as `http://localhost:3000/api/focus/max`, so a web app on another port gets no fallback.
  - 4. The loopback port comes from storage, and a value outside 1 to 65535 or not a whole number becomes 47615.
  - 5. The heartbeat to loopback is sent after a good answer and its failure is ignored.
  - 6. A pairing token with spaces around it is trimmed, and an empty one counts as none.
  - 7. A test sends a 70 KB body and finds it dropped.
- **Data:** the stored port and token.
- **API and events:** `POST /v1/heartbeat`.
- **UI:** none.
- **Repo placement:** `apps/extension/src/sync.ts` and `apps/extension/src/state.ts`.
- **Dependencies:** AMB-39900.
- **Acceptance:**
  - [ ] 64 KB limit kept.
  - [ ] 5 second limit kept.
  - [ ] Fixed address stated.
  - [ ] Port normalized.
  - [ ] Token trimmed.
- **Test plan:** unit (oversize body, stalled body, port 0 and 70000), manual script (run the web app on another port).
- **Sources:** `apps/extension/src/sync.ts`, `apps/extension/src/state.ts`.
- **Baseline:** `[x]` `MAX_RESPONSE_BYTES` is 64 KB, `FETCH_TIMEOUT_MS` is 5000, `FALLBACK_URL` is the fixed localhost:3000 address and `normalizePort` falls back to `DEFAULT_PORT`; the server side loopback listener in the native app is not read in this pass, at commit 37105ab.
- **Arabic and RTL:** Direction independent.
