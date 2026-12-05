# 27.3 Device identity

**Status:** reachable - `apps/web/app/settings/security/page.tsx` exists and the import graph reaches it; `apps/web/tests/malformed-input-routes.test.ts` imports it; not driven in a browser.

A device identity is an ECDSA P-256 key pair generated on the device. The private key never leaves it, and the public key is what peers and the server verify. The helpers are in `packages/core/src/identity-crypto.ts` and the storage row is `online_identity` in `packages/db/src/schema.ts`.

**Citation check, 2026-12-02, main d1fefbaea:** 4 ticked entries in this file cite a path that does not resolve. Each is flagged in place under its Baseline line with what was checked and what the code actually does; no claim is corrected or deleted and every acceptance box is untouched.

### ENC-020 Key pair generation and storage

- **Parent / sub-features:** children ENC-021 (signed requests), ENC-025 (registration), ENC-026 (revocation)
- **What it does:** On first use the app generates a P-256 key pair, stores the private key in the device database, and keeps the public key for registration and for showing a fingerprint.
- **Rules and edge cases:**
  - 1. `generateIdentityKeyPair` returns base64 `publicKey` and `privateKey`; the curve is P-256 with ECDSA and SHA-256.
  - 2. The row is `online_identity` with `mode` (`device_key`, `magic_link`, `offline`), `user_id`, `alias`, `pub_key`, `priv_key` and `registered_at`.
  - 3. The table is in `DEVICE_LOCAL_TABLES`, so `backupAll` exports it empty and `restoreAll` ignores incoming rows.
  - 4. A second generation replaces the row only after the new key registers successfully (ENC-025), so a failed registration does not leave the device without a key.
  - 5. The private key is read only inside the crypto module; a lint rule bans importing it elsewhere.
  - 6. The alias is a display string and is not part of the key; changing the alias does not require a new key.
- **Data:** `online_identity` per `packages/db/src/schema.ts`; no migration.
- **API and events:** `generateIdentityKeyPair`, `signIdentityPayload`, `verifyIdentityPayload` in `packages/core/src/identity-crypto.ts`.
- **UI:** Settings, Security, `This device` with the alias and the fingerprint.
- **Repo placement:** core `packages/core/src/identity-crypto.ts`, db `packages/db/src/backup.ts`, page `apps/web/app/settings/security/page.tsx`.
- **Dependencies:** ENC-010, ENC-015, PRM-077.
- **Acceptance:**
  - [ ] The curve and hash are asserted by a test.
  - [ ] The table is device local.
  - [ ] Replacement happens only after a successful registration.
  - [ ] The private key is read in one module.
- **Test plan:** unit (sign and verify round trip, wrong key refused), backup test (table excluded), UI (fingerprint), manual script (register on two devices).
- **Sources:** our design; the interface and helpers are read from `packages/core/src/identity-crypto.ts`.
- **Baseline:** `[x]` generation, signing, verification and the device-local rule exist.
- **Citation check (2026-12-02, main d1fefbaea):** `apps/web/app/settings/security/page.tsx` does not resolve and no security page exists. `generateIdentityKeyPair` exists (`packages/core/src/identity-crypto.ts`), so the key pair is built and the screen is not.
- **Arabic and RTL:** The alias may be Arabic and renders in the page direction; the fingerprint is LTR.

### ENC-021 What a signed request covers

- **Parent / sub-features:** children ENC-021.1 (payload fields), ENC-021.2 (body hash), ENC-021.3 (extension rule)
- **What it does:** A signed request signs one canonical string that binds the method, the host, the path and query, the timestamp and the SHA-256 of the exact body bytes, so a captured signature cannot be moved to another route or another body.
- **Rules and edge cases:**
  - 1. The string is `lh-req:v1|<METHOD>|<host>|<pathAndQuery>|<timestamp>|<bodySha256>` from `requestSigningPayload`.
  - 2. The method is upper-cased before joining, so `get` and `GET` produce the same payload.
  - 3. The body hash is of the exact bytes sent, not of a re-serialized object.
  - 4. A field added to a request must be added to the payload in the same commit, or verification fails; the guard test covers this.
  - 5. The host is the audience host the client targeted, so a signature for one host does not verify on another.
  - 6. The signature is base64url and travels in one header, `x-lh-signature`, with the key id in `x-lh-key-id`.
- **Data:** no table.
- **API and events:** `requestSigningPayload` and `signIdentityPayload` in core; verification in the route guard.
- **UI:** none; failures surface as a refusal code.
- **Repo placement:** core `packages/core/src/identity-crypto.ts`, server `apps/web/src/server/handlers/guard.ts` (new), tests `packages/core/tests/identity-request.test.ts` (new).
- **Dependencies:** ENC-020, ENC-022, PRM-076.
- **Acceptance:**
  - [ ] The five components are all in the payload.
  - [ ] The body hash is over exact bytes.
  - [ ] A signature does not verify on another host or route.
  - [ ] The headers are fixed.
- **Test plan:** unit (payload construction, cross-route replay), handler (missing header, wrong host), manual script (sign with curl and replay on another path).
- **Sources:** our design; `requestSigningPayload` in `packages/core/src/identity-crypto.ts`.
- **Baseline:** `[x]` the payload builder exists.
- **Citation check (2026-12-02, main d1fefbaea):** `apps/web/src/server/handlers/guard.ts` does not resolve. Signed-request verification is built and lives in `apps/worker/src/signed-request.ts` (lines 13 to 84), using `requestSigningPayload` and `SIGNED_REQUEST_WINDOW_MS`. The path is wrong; the guard exists.
- **Arabic and RTL:** No interface text; header names are LTR.

### ENC-022 Signature verification and clock skew

- **Parent / sub-features:** children ENC-022.1 (window), ENC-022.2 (skew), ENC-022.3 (nonce)
- **What it does:** A signature is accepted only inside a five minute window around the verifier's clock, only once, and with a timestamp that is not more than 60 seconds in the future.
- **Rules and edge cases:**
  - 1. `SIGNED_REQUEST_WINDOW_MS` is 5 minutes and is applied in both directions.
  - 2. A timestamp more than 60 seconds ahead returns `clock_skew` so the client can prompt for a clock check.
  - 3. A nonce in the signed payload is recorded in a ledger and refused on replay (PRM-076).
  - 4. A failed verification never reveals which part failed; the response is one of `stale_signature`, `clock_skew` or `bad_signature`.
  - 5. The verifier looks up the public key by key id and refuses an unknown id without falling back to any other key.
  - 6. Verification is constant work per request; a test asserts that a bad signature and a good one take comparable time within the test's tolerance.
- **Data:** `signed_nonces` (PRM-076); no new table here.
- **API and events:** the guard returns the three codes.
- **UI:** `Your device clock may be off` for `clock_skew`, `Please try again` for `stale_signature`.
- **Repo placement:** core `packages/core/src/identity-crypto.ts`, server `apps/web/src/server/handlers/guard.ts`, tests `packages/core/tests/identity-verify.test.ts` (new).
- **Dependencies:** ENC-021, PRM-076.
- **Acceptance:**
  - [ ] The window applies in both directions.
  - [ ] Future timestamps over 60 seconds are refused.
  - [ ] Replay is refused.
  - [ ] Unknown key id is refused without fallback.
- **Test plan:** unit (window edges, skew, replay), handler (each code), UI (two messages), manual script (set the device clock forward).
- **Sources:** our design; `SIGNED_REQUEST_WINDOW_MS` is 5 minutes in `packages/core/src/identity-crypto.ts`.
- **Baseline:** `[x]` the window constant exists; `[ ]` no verifier in a route guard.
- **Citation check (2026-12-02, main d1fefbaea):** `apps/web/src/server/handlers/guard.ts` does not resolve; `SIGNED_REQUEST_WINDOW_MS` exists (`packages/core/src/identity-crypto.ts`) and is enforced in `apps/worker/src/signed-request.ts:78`.
- **Arabic and RTL:** Both messages are translated and the clock message names the device clock, not a server.

### ENC-023 Join assertions for study rooms

- **Parent / sub-features:** children ENC-023.1 (payload), ENC-023.2 (lifetime), ENC-023.3 (single use)
- **What it does:** Joining a shared study room presents a signed assertion that names the audience host, the room, an expiry and a unique id, so a leaked assertion cannot be reused after its five minutes.
- **Rules and edge cases:**
  - 1. The payload is `lh-join:v1|<host>|<room>|<exp>|<jti>` from `joinAssertionPayload`.
  - 2. `JOIN_ASSERTION_MAX_TTL_MS` is 5 minutes measured from the verifier's clock, not from the claim.
  - 3. The `jti` is 16 bytes of CSPRNG output in base64url and is recorded once accepted.
  - 4. An assertion for room A does not open room B, because the room is in the payload.
  - 5. An expired assertion returns `assertion_expired` and the client requests a new one silently, once.
  - 6. A room that no longer exists returns the same body as an expired assertion, so room ids cannot be probed.
- **Data:** `join_nonces(jti, room, seen_at)` device and server side, migration `075`.
- **API and events:** `POST /api/rooms/:id/join` with the assertion header.
- **UI:** Joining shows `Connecting` and a single retry when the assertion expired.
- **Repo placement:** core `packages/core/src/identity-crypto.ts`, handler `apps/web/src/server/handlers/online/rooms/join/route.ts` (extend existing `apps/web/src/server/handlers/online/rooms/`), tests `packages/core/tests/join-assertion.test.ts` (new).
- **Dependencies:** ENC-021, ENC-022, 09.
- **Acceptance:**
  - [ ] The room and host are in the payload.
  - [ ] The lifetime is enforced from the verifier's clock.
  - [ ] A jti is single use.
  - [ ] A missing room and an expired assertion are indistinguishable.
- **Test plan:** unit (payload, expiry, reuse), handler (replay an assertion), UI (retry once), manual script (join two rooms with one assertion).
- **Sources:** our design; `JOIN_ASSERTION_MAX_TTL_MS` and `joinAssertionPayload` exist in `packages/core/src/identity-crypto.ts`.
- **Baseline:** `[x]` the payload builder and TTL exist; `[~]` the rooms handler under `apps/web/src/server/handlers/online/rooms/` exists but does not verify assertions.
- **Citation check (2026-12-02, main d1fefbaea):** `apps/web/src/server/handlers/online/rooms/join/route.ts` does not resolve. `joinAssertionPayload` exists (`packages/core/src/identity-crypto.ts`) and is used in `apps/worker/src/study-room.ts:351` and `apps/web/src/server/online-signing.ts:10`.
- **Arabic and RTL:** Room names may be Arabic; the join screen keeps the room name in its own direction inside the translated sentence.

### ENC-024 Identity challenge and alias binding

- **Parent / sub-features:** children ENC-024.1 (challenge string), ENC-024.2 (alias binding), ENC-024.3 (replay)
- **What it does:** Registration proves possession of the private key by signing a challenge that includes the user id, a timestamp and the alias, so an alias cannot be swapped onto someone else's key.
- **Rules and edge cases:**
  - 1. `identityChallenge(userId, timestamp)` produces the challenge and `identitySigningPayload(challenge, alias)` produces the signed string.
  - 2. The verifier checks the challenge against its own clock inside the request window.
  - 3. The alias in the payload must equal the alias stored on the principal after normalization, or registration fails with `alias_mismatch`.
  - 4. A challenge is single use; the ledger from PRM-076 covers it.
  - 5. A registration for a user id that already has a key returns `already_registered` and the client switches to the replace flow (ENC-025).
  - 6. The challenge never contains the private key, a password or an email address.
- **Data:** no new table.
- **API and events:** `POST /api/devices/register` with `{ challenge, signature, alias }`.
- **UI:** Registration is invisible to the user except for a progress line and an error state for `alias_mismatch`.
- **Repo placement:** core `packages/core/src/identity-crypto.ts`, handler `apps/web/src/server/handlers/online/identity/route.ts` (extend existing `apps/web/src/server/handlers/online/identity/`).
- **Dependencies:** ENC-020, ENC-022, PRM-101.
- **Acceptance:**
  - [ ] The challenge includes the user id and timestamp.
  - [ ] The alias is compared after normalization.
  - [ ] A challenge is single use.
  - [ ] A second registration is refused with a named code.
- **Test plan:** unit (challenge build, alias mismatch), handler (register twice), UI (progress and error), manual script (change the alias in the payload and re-sign).
- **Sources:** our design; `identityChallenge` and `identitySigningPayload` exist in `packages/core/src/identity-crypto.ts`.
- **Baseline:** `[x]` the challenge helpers exist; `[~]` the identity handler exists under `apps/web/src/server/handlers/online/identity/` without assertion checks.
- **Arabic and RTL:** The alias comparison normalizes Unicode and trims, so an Arabic alias typed with a different but equivalent form still matches.

### ENC-025 Replacing a device key

- **Parent / sub-features:** children ENC-025.1 (flow), ENC-025.2 (old key), ENC-025.3 (content)
- **What it does:** Replacing a key registers a new pair and marks the old one replaced. Content is unaffected because content is not encrypted to the device key.
- **Rules and edge cases:**
  - 1. The flow requires the account session, not the old private key, so a lost key is recoverable with a password sign-in.
  - 2. The new key registers first; only then is the local row updated and the old key id marked `replaced`.
  - 3. Requests signed with the old key fail after replacement with `key_replaced`, not `bad_signature`, so the client knows to re-register.
  - 4. Content, cards and reviews are not re-encrypted, because they were never encrypted to the device key.
  - 5. The audit log records `device.replaced` with the old and new key ids.
  - 6. The old key id is kept in the record for verification of past signatures in the audit chain.
- **Data:** `device_keys(id, principal_id, pub_key, created_at, replaced_at)`, migration `076`.
- **API and events:** `POST /api/devices/replace`. Event `device.replaced`.
- **UI:** `Replace device key` in settings with a confirmation that lists what does not change.
- **Repo placement:** core `packages/core/src/identity-crypto.ts`, handler `apps/web/src/server/handlers/online/identity/route.ts`, page `apps/web/app/settings/security/page.tsx`.
- **Dependencies:** ENC-020, ENC-024, PRM-077.
- **Acceptance:**
  - [ ] Replacement does not require the old private key.
  - [ ] The new key registers before the row changes.
  - [ ] Old signatures return `key_replaced`.
  - [ ] Content is not re-encrypted.
- **Test plan:** unit (replacement state machine), handler (old key request after replace), UI (confirmation), manual script (replace on a device, sign in on another).
- **Sources:** our design.
- **Baseline:** `[ ]` no device key history table; `online_identity` holds a single row per device.
- **Arabic and RTL:** The confirmation list is translated and each item keeps the content type name in the product's Arabic wording.

### ENC-026 Revoking a device

- **Parent / sub-features:** children ENC-026.1 (revoke), ENC-026.2 (sessions), ENC-026.3 (content reach)
- **What it does:** A person can revoke a device from another device. The revoked device can no longer sign requests or keep a session, and the revocation is visible in the audit log.
- **Rules and edge cases:**
  - 1. Revocation marks the key revoked and deletes the sessions bound to it in one transaction.
  - 2. A revoked device's next request returns `key_revoked` and the client signs out locally.
  - 3. Revocation does not delete content the device synced; that content is already on the server or in the provider.
  - 4. A revoked device can re-register only after signing in with the account password, which is the recovery path for a stolen device the person still controls.
  - 5. The device list shows last seen time and the revocation state, and cannot revoke the current device.
  - 6. Revoking the last device is allowed but warns that another sign-in is needed.
- **Data:** `device_keys.revoked_at`, migration `076`.
- **API and events:** `POST /api/devices/:id/revoke`. Events `device.revoked`, `session.revoked_all`.
- **UI:** Settings, Security, `Devices` list with a revoke action per row and a warning on the current device row.
- **Repo placement:** core `packages/core/src/permissions/sessions.ts`, handler `apps/web/src/server/handlers/online/identity/route.ts`, page `apps/web/app/settings/security/page.tsx`.
- **Dependencies:** ENC-025, PRM-075, PRM-040.
- **Acceptance:**
  - [ ] Revocation and session deletion are one transaction.
  - [ ] A revoked device gets `key_revoked`.
  - [ ] Content is not deleted.
  - [ ] The current device cannot be revoked from the list.
- **Test plan:** unit (revocation state), handler (request after revoke), UI (list states), manual script (revoke a second device).
- **Sources:** our design.
- **Baseline:** `[ ]` no device list or revocation.
- **Arabic and RTL:** The device list mirrors; device labels may be Arabic and the last-seen time uses the relative format from 13.

### ENC-027 Several devices, one account, separate keys

- **Parent / sub-features:** children ENC-027.1 (per-device key), ENC-027.2 (no key transfer), ENC-027.3 (list)
- **What it does:** Each device holds its own key. Keys are never copied between devices, and the account can list every device with its own fingerprint.
- **Rules and edge cases:**
  - 1. A new device generates its own pair; the app never asks the old device to send a key.
  - 2. A device that is offline for a long time keeps working with its own key; revocation is the only thing that stops it.
  - 3. The device list is ordered by last seen and shows the platform and the fingerprint prefix.
  - 4. Two devices with the same fingerprint are a warning state, because it means a key was copied outside the app.
  - 5. The account never displays a private key, only the fingerprint.
  - 6. A device that has never signed in shows as `pending` and expires after 7 days.
- **Data:** `device_keys` per ENC-025.
- **API and events:** `GET /api/devices` returns the list without keys.
- **UI:** Device list rows with platform, last seen and fingerprint; a warning banner on a duplicate fingerprint.
- **Repo placement:** core `packages/core/src/permissions/devices.ts` (new), handler `apps/web/src/server/handlers/online/identity/route.ts`, page `apps/web/app/settings/security/page.tsx`.
- **Dependencies:** ENC-025, ENC-026, ENC-010.
- **Acceptance:**
  - [ ] Keys are never transferred between devices.
  - [ ] Duplicate fingerprints raise a warning.
  - [ ] The list never contains a private key.
  - [ ] Pending devices expire.
- **Test plan:** unit (duplicate detection), handler (list shape), UI (warning banner), manual script (restore a backup on a second device and compare).
- **Sources:** our design; `DEVICE_LOCAL_TABLES` in `packages/db/src/backup.ts` is why a restored device starts with a new key.
- **Baseline:** `[~]` the device-local rule exists; `[ ]` no device list.
- **Arabic and RTL:** Platform names stay LTR; the warning banner is translated and names the two devices by their labels.

### ENC-028 Publishing a public key to peers

- **Parent / sub-features:** children ENC-028.1 (publication), ENC-028.2 (lookup), ENC-028.3 (rotation)
- **What it does:** A public key is published with a key id so a peer can verify a signature without asking the signer for the key at verification time.
- **Rules and edge cases:**
  - 1. The published record is `{ keyId, principalId, pubKey, createdAt, replacedAt }` and never contains the private key.
  - 2. The key id is the first 16 hex characters of the SHA-256 of the public key bytes.
  - 3. A peer looks up a key by id and refuses an unknown id; it never guesses a key from a principal.
  - 4. A replaced key stays published with its `replacedAt` so old signatures still verify.
  - 5. A revoked key stays published with `revokedAt` and a peer refuses signatures made after the revocation time.
  - 6. Publication happens on registration and on replacement, in the same request.
- **Data:** `device_keys` with `revoked_at` from ENC-026; the public view is a projection without `priv_key`, which is never in this table.
- **API and events:** `GET /api/keys/:keyId` returns the public record.
- **UI:** A peer-facing verification failure shows `This signature could not be verified` with no key detail.
- **Repo placement:** core `packages/core/src/identity-crypto.ts`, handler `apps/web/src/server/handlers/keys/route.ts` (new).
- **Dependencies:** ENC-020, ENC-025, ENC-026.
- **Acceptance:**
  - [ ] The published record has no private material.
  - [ ] The key id derivation is documented and tested.
  - [ ] Replaced and revoked keys stay published.
  - [ ] A signature after revocation is refused.
- **Test plan:** unit (key id derivation, projection), handler (lookup, revoked key), UI (failure sentence), manual script (verify a signature made before a revocation).
- **Sources:** our design.
- **Baseline:** `[ ]` no key publication endpoint.
- **Arabic and RTL:** The failure sentence is translated and carries no key id, so it cannot be used to enumerate keys.
