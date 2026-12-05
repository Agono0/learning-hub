# 74.1 Pairing and trusted peers (AS BUILT)

Header: read at `origin/main` `26a792f0`. Files: `packages/core/src/local-sync/pairing.ts` (226 lines), `trust.ts` (71), `packages/db/src/repos/trusted-peers.ts`, migration `packages/db/src/migrations/219-trusted-peers.ts`, `apps/web/src/server/handlers/nearby/{access.ts,pairing/route.ts,peers/route.ts}`. Nothing was run.

### LSA-101 Pairing code and the pairing session state machine

- **Status:** AS BUILT.
- **Parent / sub-features:** LSA local sync as built. Siblings LSA-102 (route), LSA-103 (trust). Intent: DISC-031, DISC-032 in folder 26.
- **What it does:** One in-memory pairing attempt: a code shown once, a hidden pair secret, a 120 second window and five wrong entries before lockout. Runtime-neutral, nothing is written to disk, logged or sent.
- **Rules and edge cases:**
  1. The code is 8 characters from `23456789ABCDEFGHJKLMNPQRSTUVWXYZ` (32 symbols, no 0, O, 1, I, L), drawn one per random byte with modulo 32, so there is no bias (`PAIRING_CODE_ALPHABET`, `PAIRING_CODE_LENGTH`).
  2. Display form is `XXXX-XXXX`. `normalizePairingCode` uppercases and strips every non-alphanumeric character, and returns null unless exactly 8 alphabet characters remain; a null counts as a wrong entry, it never throws.
  3. `PAIRING_CODE_TTL_MS` is 120000. `expiresAt` is `now + ttl` at `start`. `snapshot(now)` reports `failed` with failure `expired` once `now >= expiresAt`, even if nobody confirmed, and hides the code (`code: null`).
  4. `PAIRING_MAX_ATTEMPTS` is 5. Each wrong or malformed entry increments the counter; the fifth sets status `failed`, failure `locked`. After that `confirm` returns the stored failure without comparing. `attemptsRemaining` is `max(0, 5 - attempts)`.
  5. A plain mismatch keeps the session open while tries remain; expiry, lockout and a second confirm are terminal. A confirmed session answers any later `confirm` with `failed/expired`.
  6. The pair secret is 32 random bytes, base64url without padding, created at `start`, handed out by `takePairSecret()` exactly once and only after a successful confirm; a second call returns null. It is never in `snapshot`.
  7. The comparison is a constant-time XOR over the 8 characters, so a near miss leaks nothing about matched positions.
  8. `cancel()` on an open session sets `failed/expired`; on a spent session it does nothing.
  9. Session ids are `pair-<time base36>-<counter base36>`, unique per process.
  10. With no Web Crypto `getRandomValues`, `start` throws `pairing: no cryptographic random source available`.
- **Data:** `PairingSnapshot {sessionId, status, code, expiresAt, attemptsRemaining, failure}`; status `awaiting_confirm | confirmed | failed`; failure `expired | locked | mismatch | null`.
- **API and events:** none directly; used by LSA-102.
- **UI:** none here. The sheet in `NearbyPanel.tsx` shows the countdown, display only.
- **Repo placement:** `packages/core/src/local-sync/pairing.ts`; tests `packages/core/tests/local-sync-pairing.test.ts`.
- **Dependencies:** Web Crypto (CSPRNG).
- **Acceptance:**
  - [x] The alphabet has 32 symbols and codes are 8 characters (test "uses an unambiguous 32-symbol alphabet and 8 characters").
  - [x] Five wrong entries lock and the sixth never compares (test "locks after five wrong entries and never compares again").
  - [x] A malformed entry counts as a wrong one (test "counts a malformed entry as a wrong one").
  - [x] The code expires at 120 seconds, from the snapshot too (tests "expires at 120 seconds and hides the code afterwards", "reports expiry from the snapshot before anyone confirms").
  - [x] A spent code cannot confirm twice and the secret is handed out once (tests "refuses a second confirmation of a spent code", "confirms the right code once and keeps the secret until it is taken").
- **Test plan:** the 13 `it` blocks in `local-sync-pairing.test.ts` cover rules 1 to 9. Rule 10 (no random source) has no test.
- **Sources:** repo, `pairing.ts` read in full.
- **Baseline:** [x] implemented and tested, except rule 10 [ ].
- **Arabic and RTL:** the code is Latin characters and digits in a fixed alphabet; the UI must render it LTR even in an RTL page (see LSA-106 for the panel's `dir`).

### LSA-102 The pairing route

- **Status:** AS BUILT.
- **Parent / sub-features:** LSA. Uses LSA-101, LSA-104, LSA-106.
- **What it does:** `/api/nearby/pairing` runs one live pairing attempt per process and writes the pair when a correct code is confirmed.
- **Rules and edge cases:**
  1. `GET` returns `{ok, session}` where session is the first live session's snapshot or null.
  2. `POST {action:'start'}` deletes every existing session first, so a dismissed sheet leaves no usable code, then creates one with `PAIRING_CODE_TTL_MS` and returns its snapshot (the only response that carries the code).
  3. `POST {action:'confirm', sessionId, code, peerDeviceId, peerName}`: an unknown id is 404 `pairing session not found or already closed`. Failure statuses: `locked` 429, `expired` 410, `mismatch` 422, body `pairing_<reason>` with `reason` and the snapshot. Only `mismatch` keeps the session; the others delete it.
  4. On success the route generates `pairId = crypto.randomUUID()`, writes the pair with `keyRef = pairId` (an opaque reference, not the secret), calls `takePairSecret()` to drop the secret from the object, deletes the session, and returns the peer without `keyRef`.
  5. `POST {action:'cancel', sessionId}` cancels, deletes and returns the snapshot.
  6. Expired or closed sessions are pruned on every request; the 10 minute grace (`EXPIRED_SESSION_GRACE_MS`) lets a late confirm get 410 instead of 404 on POST, while `GET` prunes with no grace.
  7. State is a module-level `Map`; a restart clears every open code by design.
  8. The pair secret is never stored: the route keeps only `keyRef`, and the platform bridge that would hold the secret is NOT BUILT (LSA-405).
- **Data:** in-memory `Map<string, PairingSession>`; one `trusted_peers` row on success.
- **API and events:** the four verbs above; no events.
- **UI:** `NearbyPanel.tsx` pairing sheet (show code, enter code).
- **Repo placement:** `apps/web/src/server/handlers/nearby/pairing/route.ts`, `apps/web/app/api/nearby/pairing/route.ts`; tests `apps/web/tests/nearby-api.test.ts`.
- **Dependencies:** LSA-101, LSA-104, LSA-106.
- **Acceptance:**
  - [x] Start returns a dashed 8 character code and a two minute window (test "starts a session with a dashed 8-character code and a two minute window").
  - [x] Confirm succeeds once and writes the pair (test "confirms the code once and writes the pair").
  - [x] Lockout and expiry are enforced server side (tests "counts wrong entries and locks after five, server side", "expires the code after 120 seconds").
  - [x] Cancel drops the session; an unknown id is rejected (tests "reports the open session and drops it on cancel", "rejects an unknown session").
- **Test plan:** `nearby-api.test.ts`, first six tests.
- **Sources:** repo, route read in full.
- **Baseline:** [x].
- **Arabic and RTL:** server messages are English developer text; the panel maps statuses to localized copy.

### LSA-103 Trust helpers

- **Status:** AS BUILT.
- **Parent / sub-features:** LSA. Intent DISC-034, DISC-035.
- **What it does:** Pure functions that decide what a trusted peer is called, whether it is active, and whether a session may open.
- **Rules and edge cases:**
  1. `peerLabel` returns the trimmed alias when it has any non-space character, else `displayName`.
  2. `isPeerActive` is `revokedAt === null`. `canOpenSession` is false for null, undefined or a revoked peer.
  3. `findPeerByDevice` matches on `deviceId`, so a rename never breaks the lookup.
  4. `sortPeersForDisplay` puts active before revoked, then `localeCompare` of the label; it returns a copy.
  5. `peerStateLabel` returns key `revoked` (value empty), `neverSynced` (value empty) or `lastSync` (value `formatTime(lastSyncAt)`); it reads only dates, never content.
- **Data:** `TrustedPeerLike`.
- **API and events:** none.
- **UI:** list rows and notices in `NearbyPanel.tsx`.
- **Repo placement:** `packages/core/src/local-sync/trust.ts`; tests `local-sync-trust.test.ts`.
- **Dependencies:** none.
- **Acceptance:**
  - [x] Alias wins, advertised name is the fallback (test "prefers the local alias and falls back to the advertised name").
  - [x] A missing or revoked pair never opens a session (test "never opens a session with a missing or revoked pair").
  - [x] Active pairs sort before revoked (test "lists active pairs before revoked ones, each by label").
- **Test plan:** six `it` blocks in `local-sync-trust.test.ts`.
- **Sources:** repo, `trust.ts` read in full.
- **Baseline:** [x].
- **Arabic and RTL:** `localeCompare` runs in the runtime default locale, not the app locale, so Arabic labels sort by the host locale; no test pins this.

### LSA-104 The trusted_peers table and its repo

- **Status:** AS BUILT.
- **Parent / sub-features:** LSA. Migration 219 (L4 block 217 to 222).
- **What it does:** Stores each pair: stable device id, advertised name, opaque key reference, local alias, timestamps.
- **Rules and edge cases:**
  1. Columns: `pair_id` (PK), `device_id` (not null), `display_name`, `key_ref` (nullable), `alias` (nullable), `paired_at`, `last_sync_at`, `revoked_at`. Unique index `trusted_peers_device_uq` on `device_id`.
  2. `recordPairing` for a device that already exists updates in place: new `pairId`, `displayName`, `keyRef`, `pairedAt`, `revokedAt = null`, and keeps the alias and `lastSyncAt`. A new device inserts.
  3. `renameTrustedPeer` trims the alias, stores null when empty, and truncates to 80 characters; unknown pair returns null.
  4. `revokeTrustedPeer` sets `revokedAt` (default `Date.now()`) and `keyRef = null`; the row stays so the list can show "revoked"; unknown pair returns null.
  5. `markPeerSynced(pairId, at)` stamps `last_sync_at`.
  6. `listTrustedPeers` orders by `display_name` ascending and includes revoked rows. `isDeviceTrusted` is true only for an unrevoked row.
  7. The table is registered once and in numeric order in `migrations/index.ts` (`trustedPeersMigration`).
  8. KNOWN GAP: at this commit `trusted_peers` is in neither `SKIP_TABLES` (`sync.ts`) nor `DEVICE_LOCAL_TABLES` (`backup.ts`), checked with `git grep`. A pair is a trust decision about one peer made on this device and its `key_ref` must never travel in a sync bundle or backup, so both lists need the name. Both files are lead-only, so this entry records the gap and does not fix it. A test that every device-local table is in both lists does not exist yet.
- **Data:** table above; type `TrustedPeerRow`.
- **API and events:** repo functions only.
- **UI:** via LSA-105.
- **Repo placement:** `packages/db/src/schema.ts` (table `trusted_peers`), `packages/db/src/repos/trusted-peers.ts`; tests `packages/db/tests/trusted-peers.test.ts`.
- **Dependencies:** migration registration test (`migration-registration.test.ts`).
- **Acceptance:**
  - [x] Registered once and in order; created on a fresh database (tests "is registered once and in order", "creates the table on a fresh database").
  - [x] Re-pairing keeps the alias, resets `paired_at`, clears revocation (test "re-pairs the same device: new key, fresh paired_at, alias kept, revocation cleared").
  - [x] Revoke drops the key reference and keeps the row (test "revokes by dropping the key reference and keeping the row").
  - [ ] `trusted_peers` is excluded from sync merge and backup export (no test yet; see rule 8).
  - [x] Emptying the alias clears it (test "renames locally and clears the alias when the name is emptied").
- **Test plan:** eight `it` blocks in `trusted-peers.test.ts`.
- **Sources:** repo; schema lines for `trusted_peers`.
- **Baseline:** [x] except rule 8, which is an open gap [ ].
- **Arabic and RTL:** aliases are free text in any script; the 80 character cap counts UTF-16 code units, not graphemes, so a long Arabic alias with combining marks can cut mid-cluster (not tested).

### LSA-105 The peers route

- **Status:** AS BUILT.
- **Parent / sub-features:** LSA. Intent DISC-034, DISC-035.
- **What it does:** `/api/nearby/peers` lists, renames and revokes trusted devices.
- **Rules and edge cases:**
  1. `GET` returns `{ok, peers}` sorted by `sortPeersForDisplay`; each peer has `pairId, deviceId, displayName, alias, label, active, pairedAt, lastSyncAt, revokedAt`. `keyRef` is never returned.
  2. `PATCH {pairId (1..64), alias (null or up to 80)}` renames; unknown pair is 404 `no such paired device`; the response is the fresh list.
  3. `DELETE ?pairId=` revokes; a missing query is 400 `pairId is required`; unknown pair is 404.
  4. Revocation leaves synced content untouched and makes later sessions refuse (see LSA-103 rule 2).
  5. Each exported method calls `requirePrincipal(req)` before reading a body (LSA-106).
- **Data:** `trustedPeersRepo`.
- **API and events:** three verbs.
- **UI:** trusted list in `NearbyPanel.tsx`.
- **Repo placement:** `apps/web/src/server/handlers/nearby/peers/route.ts`; tests `nearby-api.test.ts`, `nearby-access.test.ts`.
- **Dependencies:** LSA-103, LSA-104, LSA-106. The route is in `apps/web/tests/fixtures/undeclared-routes.json` (`api/nearby/peers`).
- **Acceptance:**
  - [x] Rename works and an unknown peer is refused (tests "renames a peer locally", "refuses to rename an unknown peer").
  - [x] Revoke keeps the row; revoked pairs list after active ones (tests "revokes a pair and keeps the row for the record", "lists revoked pairs after active ones").
- **Test plan:** four tests in `nearby-api.test.ts`.
- **Sources:** repo, route read in full.
- **Baseline:** [x].
- **Arabic and RTL:** labels are returned as stored; the client applies RTL.

### LSA-106 The access seam

- **Status:** AS BUILT.
- **Parent / sub-features:** LSA. Every nearby route depends on it.
- **What it does:** `requirePrincipal(req)` is the one declared guard each nearby route calls first, so default-deny can replace it in one place.
- **Rules and edge cases:**
  1. In local single-user mode (`LOCAL_SINGLE_USER_MODE = true`) with no `authorization` header it returns `{principalId: 'local'}`.
  2. Any request carrying an `authorization` header fails closed with 401 `principal guard not wired`: credentials mean a real principal this build cannot verify.
  3. If the mode flag is false it throws 401 `principal required`.
  4. A test walks every `route.ts` under the nearby handlers and fails when an exported method does not call the guard exactly once.
  5. The swap point is the function body; lane 8's guard replaces it. Do not add a second guard in a route.
- **Data:** `NearbyPrincipal {principalId}`.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/src/server/handlers/nearby/access.ts`; test `apps/web/tests/nearby-access.test.ts`.
- **Dependencies:** `@/lib/api` `ApiError`.
- **Acceptance:**
  - [x] Every nearby route imports the guard and calls it once per exported method (test "every nearby route imports the guard and calls it once per exported method").
  - [x] No credentials answers local owner; credentials fail closed; the route layer refuses (tests "answers with the local owner when no credentials are present", "fails closed on a caller carrying credentials it cannot verify", "refuses through the route layer, not just the seam").
- **Test plan:** five tests in `nearby-access.test.ts`.
- **Sources:** repo, `access.ts` read in full.
- **Baseline:** [x].
- **Arabic and RTL:** not applicable, no user-facing text.
