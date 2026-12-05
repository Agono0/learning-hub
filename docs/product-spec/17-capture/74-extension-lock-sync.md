# 17.74 Extension lock sync

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover how the extension gets and keeps the focus lock, read from `sync.ts`, the service worker alarm and the sync test names. Security claims in code comments are the repo's own and the entries say where they were checked by test name only; nothing here was run.

### XSY-001 Where the focus lock comes from and how far to trust it

- **Parent / sub-features:** XSY-000 extension lock sync. Children XSY-002, XSY-003.
- **What it does:** The three sources of the lock, in order, and what each one proves.
- **Rules and edge cases:**
  1. Verified order in `runSync`: 1) native loopback bridge `http://127.0.0.1:<port>/v1/lock` with the pairing token as a bearer header; 2) the web fallback `http://localhost:3000/api/focus/max?nonce=<n>`, accepted only with a verified HMAC proof; 3) the cached lock; else rules are cleared.
  2. Verified and stated in the file's own header: the loopback path is NOT authenticated by the extension in the sense of server identity; the bearer token goes to whichever local process owns the port, and the `source` label 'loopback' is descriptive, not a security assurance. This is a risk to name to the user: another local program that listens on that port can receive the token and send a lock with any domain list.
  3. Verified: the web fallback sends a fresh 16 random byte nonce (url safe base64) per request; the response is trusted only through its signed `proof` (`verifyLockProof(token, nonce, proof, now)`); unsigned fields are ignored; with no pairing token no web request is made at all; the token is never sent in the URL or body of the fallback (test name 'never sends the token in a URL or body').
  4. Verified: a response that fails verification is handled as a failed fetch, so a forged 'active false' cannot clear a real cached lock and a forged 'active true' installs nothing (two named tests).
  5. Verified: a newer sync pass makes an older one drop its result (`isLatest`), so rules and state are written by the latest pass only.
  6. Verified: heartbeat: after a good loopback read the worker posts `{extensionId}` to `/v1/heartbeat` with the token and does not wait for it; a failure is ignored.
  7. Rule: the popup shows the source in words: 'Lock from the Learning HUB app', 'Lock from the web app, verified', 'Last known lock (cached)', 'No lock'; today it shows only Active Lockdown or Idle.
  8. Rule: the settings text says plainly: 'The app on this computer is trusted by its port number. If you run other local servers, pick a port only Learning HUB uses.'
  9. Rule: a lock the extension cannot verify is never extended and never more strict than the last verified one (this is the existing design; the spec keeps it).
- **Data:** `StoredLock {active, endsAt|null, domains[], source: loopback | fallback-verified | legacy, migratedAt?}`; `ExtensionState {pairingToken, loopbackPort, lastKnownLock}`.
- **API and events:** `runSync(deps, isLatest)` returns 'loopback', 'fallback-verified', 'cache' or 'none' (exists); `verifyLockProof` in core.
- **UI:** Popup status line with the source in words.
- **Repo placement:** apps/extension/src/sync.ts (exists)
- **Dependencies:** XSY-002
- **Acceptance:**
  - [ ] The popup shows one of 4 source phrases.
  - [ ] A forged unsigned reply changes nothing (existing tests).
  - [ ] No web request is made without a pairing token.
  - [ ] The token is absent from every URL and body of the fallback.
  - [ ] The settings text about the port is visible.
- **Test plan:** Existing cases by name: 'installs and caches a verified fallback proof with provenance', 'a forged unsigned active:false does not clear an active cached lock', 'a forged unsigned active:true installs nothing and does not poison the cache', 'rejects a proof signed with another token, for another nonce, or tampered', 'a replayed old response fails because every request uses a fresh nonce binding', 'disables the fallback with no pairing token (no web request at all)', 'never sends the token in a URL or body of the web fallback', 'the loopback result still applies and is saved as loopback'. New: `popup_source_phrase_loopback`, `popup_source_phrase_verified`, `popup_source_phrase_cache`, `popup_source_phrase_none`, `port_warning_text_present`.
- **Sources:** `apps/extension/src/sync.ts` (all 211 lines), `apps/extension/src/service-worker.ts` (lines 64 and 101), `apps/extension/src/popup.ts` and the case names in `apps/extension/tests/sync.test.ts`; `MAX_LOCK_HORIZON_MS` in `packages/core/src/focus-lock/fallback-proof.ts` (line 27).
- **Baseline:** `[x]` the sync order, the proof check, the nonce and the stale pass guard exist with tests (verified by reading, not run); the source phrases and the port warning are `[ ]`; loopback server identity is not verified by design (stated in the file).
- **Arabic and RTL:** Source phrases and the warning need Arabic.

### XSY-002 Cached locks, legacy entries and the 4 hour ceiling

- **Parent / sub-features:** XSY-001.
- **What it does:** How long a lock keeps blocking when no source answers.
- **Rules and edge cases:**
  1. Verified `cachedLockUntil`: an inactive lock or one with no end gives null (nothing honored); an unparsable end gives null; a verified or loopback entry is honored until its own end.
  2. Verified legacy rule: an entry written before the source field existed is labeled 'legacy'; on first sight the worker stamps `migratedAt` with the current time and saves it once; it is honored until the earlier of its own end and `migratedAt + MAX_LOCK_HORIZON_MS` (the file's comment says 4 hours; the constant is the product hard cap in minutes times 60000); it is never refreshed, so it can only shorten.
  3. Verified: a `migratedAt` in the future (clock moved back or edited storage) is clamped to now, so the window cannot reach past now plus the ceiling.
  4. Verified: a verified fallback proof replaces a legacy entry; a verified lock whose end is later than the signed hard cap is installed with the earlier end; after token rotation proofs signed with the old token are rejected and the cache decides.
  5. Verified: when the cache says the lock is over (`until <= now`) the rules are cleared; when there is no cache and no source, rules are cleared too, so a user with no connection and no cache is not blocked (fail open for the user).
  6. Verified: a clock set forward ends a cached lock early and a clock set back cannot extend past now plus the ceiling; the end time is never taken from anything but the stored value.
  7. Rule: the popup shows 'Using saved lock until 14:30' when the source is cache, with the real end the code honors (the smaller of the end and the legacy window), not the stored end.
  8. Rule: when a lock ends because it expired, the popup shows 'Session ended' once; today it shows Idle only.
  9. Rule: the 'fail open' behavior is stated in the help text: 'If Learning HUB cannot be reached and there is no saved lock, nothing is blocked.'
- **Data:** `migratedAt` ISO text on legacy entries; constants `MAX_LOCK_HORIZON_MS`.
- **API and events:** `cachedLockUntil(lock, nowMs)` (exists, exported).
- **UI:** Popup line for cache with the honored end; one 'Session ended' line.
- **Repo placement:** apps/extension/src/sync.ts (exists)
- **Dependencies:** XSY-001
- **Acceptance:**
  - [ ] A legacy entry first seen at 10:00 with end 20:00 is honored until 14:00 (10:00 plus 4 h).
  - [ ] A legacy entry with end 11:00 is honored until 11:00.
  - [ ] A migratedAt of tomorrow is treated as now.
  - [ ] The popup shows the honored end, not the stored end.
  - [ ] With no cache and no source, rules are cleared.
- **Test plan:** Existing cases by name: 'honors a legacy entry on first sight, stamps migratedAt once, and never relabels it', 'caps the honoring window at migratedAt + 4h and never beyond the original end', 'first-seen survives restarts and failed fetches and expires 4h after the first sight', 'a first-seen time in the future (clock moved back) cannot extend past now + 4h', 'never outlives its own original endsAt', 'an inactive legacy entry clears and is not stamped', 'a verified result replaces the legacy entry', 'after token rotation, proofs signed with the old token are rejected and the cache decides'. New: `popup_shows_honored_end_not_stored_end`, `popup_session_ended_once`, `help_text_fail_open_present`, `cached_until_unparsable_end_null` (pure).
- **Sources:** `apps/extension/src/sync.ts` (all 211 lines), `apps/extension/src/service-worker.ts` (lines 64 and 101), `apps/extension/src/popup.ts` and the case names in `apps/extension/tests/sync.test.ts`; `MAX_LOCK_HORIZON_MS` in `packages/core/src/focus-lock/fallback-proof.ts` (line 27).
- **Baseline:** `[x]` the cache and legacy rules exist with 8+ named tests (verified by reading, not run); the popup lines and the fail open help text are `[ ]`. The hard cap is 240 minutes (`MAX_FOCUS_HARD_CAP_MINUTES` in `packages/core/src/focus-lock/session.ts`, verified), which is the 4 hours.
- **Arabic and RTL:** Popup lines and the help text need Arabic; times use the browser locale and chosen digits.

### XSY-003 Sync timing, limits and what the user sees when it fails

- **Parent / sub-features:** XSY-001, XSY-002.
- **What it does:** The numbers that bound each sync, and the silent failures.
- **Rules and edge cases:**
  1. Verified numbers: the worker creates an alarm with a period of 0.5 minute (30 seconds, `service-worker.ts` line 101); each request has a 5000 ms timeout covering headers and body; a response body over 65536 bytes (64 KiB) is refused, by the declared length first and by a stream count otherwise, and the stream is cancelled as soon as the cap is crossed.
  2. Verified: an invalid or oversize body, a non 2xx reply, a timeout and a network error all end in the same null result and move to the next source, so the user cannot tell 'app is closed' from 'reply was too big' from 'proof failed'.
  3. Verified: a stalled body is aborted by the same timeout (test name 'times out a hung request and a stalled body, then uses the cache').
  4. Verified: the popup reads storage once when it opens and never again, so an open popup does not update when the lock starts or ends, and nothing shows the last successful sync time.
  5. Unverified: whether the browser honors a 30 second alarm period in every supported version (the extension API may enforce a minimum); the spec records it as a risk, not a fact.
  6. Rule: the extension stores `lastSyncAt` and `lastSyncResult` (one of loopback, fallback-verified, cache, none, and a failure reason code: no_token, timeout, too_large, bad_json, bad_proof, http_error) and the popup shows 'Last checked 12:04:30, from the app'.
  7. Rule: after 3 failed passes in a row (90 seconds) the popup shows 'Cannot reach Learning HUB; using the saved lock' (or 'no saved lock') and the badge text turns to '!'.
  8. Rule: the failure reason is for the user's help line only; nothing about the response body is stored.
  9. Rule: the popup listens for storage changes and updates its lines without a reopen.
- **Data:** Proposed storage `lastSyncAt`, `lastSyncResult`, `failStreak`; constants `FETCH_TIMEOUT_MS` 5000, `MAX_RESPONSE_BYTES` 65536.
- **API and events:** `readBoundedJson(res, max, signal)` and `runSync` (exist); `chrome.storage.onChanged` (browser).
- **UI:** Popup last checked line, a failure line after 3 misses, a badge mark.
- **Repo placement:** apps/extension/src/sync.ts (exists)
- **Dependencies:** XSY-001, XSY-002
- **Acceptance:**
  - [ ] The popup shows the last check time and its source.
  - [ ] 3 failed passes show the failure line and the '!' badge.
  - [ ] A 70000 byte body is refused and counted as too_large.
  - [ ] A body stalled for 6 s is aborted at 5 s.
  - [ ] The popup updates when the lock changes, with no reopen.
- **Test plan:** Existing cases by name: 'ignores an oversized body and a non-JSON body', 'the stream cap holds without a content-length header', 'cancels the stream as soon as the cap is crossed', 'a declared oversize content-length is refused without reading', 'times out a hung request and a stalled body, then uses the cache', 'overlapping passes: only the latest writes state or rules', 'a stale pass (a newer one started) applies nothing'. New: `reason_code_too_large`, `reason_code_timeout`, `reason_code_bad_proof`, `fail_streak_3_shows_line`, `fail_streak_resets_on_success`, `badge_exclamation_after_3`, `popup_updates_on_storage_change`, `last_checked_line_format`, `no_body_text_stored`, `alarm_period_0_5_documented`.
- **Sources:** `apps/extension/src/sync.ts` (all 211 lines), `apps/extension/src/service-worker.ts` (lines 64 and 101), `apps/extension/src/popup.ts` and the case names in `apps/extension/tests/sync.test.ts`; `MAX_LOCK_HORIZON_MS` in `packages/core/src/focus-lock/fallback-proof.ts` (line 27).
- **Baseline:** `[x]` the 5 s timeout, the 64 KiB cap, the stream cancel and the alarm exist with tests (verified by reading, not run); reason codes, the fail streak, the popup updates and the last checked line are `[ ]`; the minimum alarm period is unverified.
- **Arabic and RTL:** Texts need Arabic; times and counts use the chosen digits.
