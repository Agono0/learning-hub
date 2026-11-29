# Web test-encoded contracts: online identity, rooms, socket, guest labels, remote leagues

Grounded in `apps/web/tests/{online-signing,online-rooms-reissue,online-socket-lifecycle,online-guest-label,remote-leagues-actions,remote-leagues-panel,remote-roster}.test.ts` (read this session).

### PLAT-1125 Online signing contract

- **What it does:** tests/online-signing.test.ts (165 lines) pins the identity-crypto surface: key generation, join-assertion payloads, request-signing payloads, and verification.
- **Repo placement:** `apps/web/tests/online-signing.test.ts` over `@learning-hub/core/identity-crypto`.
- **Rules:**
  - `generateIdentityKeyPair` produces the device identity; `joinAssertionPayload` and `requestSigningPayload` build the exact signed shapes, and `verifyIdentityPayload` verifies them.
  - `digestHex` is the pinned hashing helper for payload binding.
  - The suite uses a synthetic generated key pair only; no real identity or key store is ever read.
  - A tampered payload fails verification; signature and payload are bound.
- **Acceptance:**
  - [ ] A signed payload verifies; a modified one does not.
  - [ ] No real key material appears in the suite.
- **Baseline:** [x] Implemented: `apps/web/tests/online-signing.test.ts` shipped.
- **Dependencies:** DISC-545 (crypto primitives), PLAT-1067.
- **Cross-references:** Test-side pair of DISC-1071 (canonical implementation entry).
- **Notes:** Online identity is the same sign-and-verify doctrine as leagues remote, generalized to rooms.

### PLAT-1126 Online rooms join assertion contract

- **What it does:** tests/online-rooms-reissue.test.ts (198 lines) pins /api/online/rooms: every call hands out a fresh single-use join assertion.
- **Repo placement:** `apps/web/tests/online-rooms-reissue.test.ts` over the online rooms route.
- **Rules:**
  - Each call returns a fresh jti, signature, and expiry; assertions are single-use and never reused across connections.
  - A device without a key gets an explicit `joinAssertion: null`.
  - When the worker reply was not usable, the `joinAssertion` key is absent entirely, so a client can tell "anonymous device" from "unverified fallback".
  - The suite uses real route handlers and the real issuer with a synthetic generated key pair.
- **Acceptance:**
  - [ ] Two calls return different jtis.
  - [ ] Keyless device gets null; unusable worker reply omits the key.
- **Baseline:** [x] Implemented: `apps/web/tests/online-rooms-reissue.test.ts` shipped.
- **Dependencies:** PLAT-1125.
- **Notes:** Null-versus-absent is the kind of distinction clients silently get wrong; the suite pins it so both states stay distinguishable.

### PLAT-1127 Online socket lifecycle contract

- **What it does:** tests/online-socket-lifecycle.test.ts (121 lines) pins the socket lifecycle against a FakeWS harness: connection states, sent frames, and closure.
- **Repo placement:** `apps/web/tests/online-socket-lifecycle.test.ts` over the socket client.
- **Rules:**
  - FakeWS models the readyState machine (CONNECTING, OPEN, and friends), records sent frames, and captures instances; the client is tested with no network.
  - The client sends the join assertion on open and handles close without leaking handlers.
  - Reconnect behavior follows the bounded-retry doctrine (PLAT-1046); a dead socket does not spin.
  - Frames sent are exactly the protocol frames; no duplicate joins.
- **Acceptance:**
  - [ ] The join frame sends once per connection.
  - [ ] Close cleans up without further sends.
- **Baseline:** [x] Implemented: `apps/web/tests/online-socket-lifecycle.test.ts` shipped.
- **Dependencies:** PLAT-1126, PLAT-1046.
- **Notes:** Socket tests with a fake transport pin the protocol without flaking on real connections.

### PLAT-1128 Online guest label contract

- **What it does:** tests/online-guest-label.test.ts (91 lines) pins the guest label: unverified and unknown senders are tagged as guests, verified ones are not.
- **Repo placement:** `apps/web/tests/online-guest-label.test.ts` over the guest-label component.
- **Rules:**
  - Unverified senders (assertion failed or absent) render with the guest tag.
  - Unknown senders (no identity record at all) render as guests too; unknown is never trusted by default.
  - Verified senders render without the guest tag.
  - The labeling is presentation-honest: it reflects verification state, not display names.
- **Acceptance:**
  - [ ] Unverified and unknown both tag as guest.
  - [ ] Verified does not tag.
- **Baseline:** [x] Implemented: `apps/web/tests/online-guest-label.test.ts` shipped.
- **Dependencies:** PLAT-1125.
- **Notes:** Default-distrust labeling is the UI half of signature verification; a missed tag would let an unverified sender look verified.

### PLAT-1129 Remote leagues web client contract

- **What it does:** tests/remote-leagues-actions.test.ts (198 lines), remote-leagues-panel.test.ts (247 lines), and remote-roster.test.ts (161 lines) pin the web client for remote leagues: action builders, panel rendering, and roster parsing.
- **Repo placement:** `apps/web/tests/remote-leagues-{actions,panel,roster}.test.ts`.
- **Rules:**
  - `buildMembershipRequest` builds an enqueue body per membership action; `buildNewInvite` and `submitMembership` follow the queue protocol (DISC-546), and `numberOr` normalizes numeric fields.
  - The panel components (`RemoteLeaguesView`, `RemoteLinkActions`, `RemoteRosterSection`, `RemoteRosterView`) render from state with `describeLinkStatus` and `describeSyncedAt` wording pinned.
  - `parseRemoteRoster` bounds roster size (`MAX_ROSTER_ROWS`, `MAX_MOD_ROWS`) and `cleanName` sanitizes display names.
  - Link-status wording distinguishes the real states; an unsynced link never reads as synced.
- **Acceptance:**
  - [ ] Each membership action builds its documented body.
  - [ ] An oversized roster truncates at the cap.
  - [ ] Status wording matches the link state.
- **Baseline:** [x] Implemented: the three suites shipped under `apps/web/tests/`.
- **Dependencies:** DISC-546, PLAT-1067, DISC-472.
- **Notes:** Bounded rosters are the UI-side of sync bounds; an unbounded roster render is a stored-denial-of-service from a hostile server.
