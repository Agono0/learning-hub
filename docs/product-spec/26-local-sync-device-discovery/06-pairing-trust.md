# 26. Local sync: pairing, trust and revocation

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Pairing has no existing implementation and no direct research source beyond the proposal in `../research/local-discovery-sync-08.md` section 12 and the permission models in its sections 5 to 8. Entries here are our design; every number is marked `proposal`. Security uses the existing envelope in `packages/core/src/sync-crypto.ts` (existing). No homemade primitives (LANES.md rule for the encryption lane applies here).

### DISC-031 Pairing model: explicit, human-confirmed, per device pair

- **Parent / sub-features:** DISC-001. Children: DISC-032 code pairing, DISC-033 QR pairing, DISC-034 trust store, DISC-035 revocation.
- **What it does:** Before any sync, the two users confirm the pair on both devices using a short code or a QR scan. Pairing creates a shared session key and a trust record on each device. Discovery alone never syncs anything.
- **Rules and edge cases:**
  1. Pairing needs an explicit action on both devices; a peer found by discovery is only a candidate.
  2. One trust record exists per device pair; re-pairing the same pair replaces the keys and records a new `paired_at`.
  3. Pairing works fully offline on LAN, BLE or Wi-Fi Direct; no server or account is involved.
  4. The pair key is derived from the exchange, stored only on the two devices, and never shown, logged or exported.
  5. Payloads after pairing use the existing E2EE envelope (AES-256-GCM, PBKDF2-SHA256 key derivation, existing `sync-crypto.ts`); the pair secret feeds the passphrase input of `encryptSyncPayload`.
  6. A device pairs with many peers; each pair has its own key.
- **Data:** `trusted_peers` table (`new`, migration 040 or later): `pair_id`, `device_id`, `display_name`, `key_ref` (opaque reference into platform key storage, `new`), `paired_at`, `last_sync_at`, `revoked_at` nullable.
- **API and events:** `PairingController.start(peerId, method)` (`new`); events `awaiting_confirm`, `confirmed`, `failed(reason)`.
- **UI:** Pairing sheet with the code or QR, a countdown, and confirm or cancel on both sides.
- **Repo placement:** `packages/core/src/local-sync/pairing.ts` (`new`), key storage via platform bridges (`new`), UI `apps/web/app/nearby/pair.tsx` (`new`).
- **Dependencies:** DISC-001, DISC-025, LSYN-003.
- **Acceptance:**
  - [ ] No sync session starts without a confirmed pair.
  - [ ] Re-pairing rotates the key and old ciphertext stays readable only with its own key or is re-synced.
  - [ ] The key never appears in logs, exports or backups (DEVICE_LOCAL behavior, see backup.ts pattern).
- **Test plan:** Unit tests on the state machine; two-device manual script on each transport.
- **Sources:** `../research/local-discovery-sync-08.md` sections 7.2 (app-layer security caution) and 12 (proposal); `packages/core/src/sync-crypto.ts` (existing code).
- **Baseline:** [ ] New. `sync-crypto.ts` envelope exists and is reused.
- **Arabic and RTL:** Pairing instructions are localized; codes are digits and unambiguous ASCII letters, printed LTR inside RTL UI.

### DISC-032 Pairing code format, expiry and attempts

- **Parent / sub-features:** DISC-031.
- **What it does:** The code path shows a short human-typable code on one device for entry on the other, with expiry and attempt limits.
- **Rules and edge cases:**
  1. Code format (proposal): 8 characters from an unambiguous alphabet (no 0 or O, no 1 or I), grouped 4-4 with a dash for display.
  2. Expiry (proposal): 120 seconds from display; an expired code requires a fresh tap, never auto-renews silently.
  3. Attempt limit (proposal): 5 wrong entries lock the code; a locked code cannot be retried and must be regenerated.
  4. Codes are single use: a confirmed pair consumes the code at once.
  5. The code is a commitment to the key exchange, not the key itself; knowing the code after confirmation grants nothing.
  6. Both devices show each other's instance name before confirm, so a wrong-peer pairing is visible.
- **Data:** Pairing attempt state in memory only; nothing persisted until `confirmed`.
- **API and events:** `failed(expired)`, `failed(locked)`, `failed(mismatch)` events.
- **UI:** Countdown ring, attempt counter after the first failure, peer name on both screens.
- **Repo placement:** `packages/core/src/local-sync/pairing.ts` (`new`).
- **Dependencies:** DISC-031.
- **Acceptance:**
  - [ ] An expired code is rejected with the expired reason.
  - [ ] Five wrong entries lock the code.
  - [ ] A consumed code cannot confirm a second session.
- **Test plan:** Unit tests on expiry, lockout and single use; manual wrong-code script.
- **Sources:** Our design; numbers are proposals. Security basis: `../research/local-discovery-sync-08.md` section 7.2 caution.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Codes avoid Arabic letters so keyboard layout never matters; helper text is localized.

### DISC-033 QR pairing payload

- **Parent / sub-features:** DISC-031.
- **What it does:** One device shows a QR code the other scans, carrying the same commitment as the typed code plus connection hints, so pairing skips typing.
- **Rules and edge cases:**
  1. Payload (proposal): a compact URI `lhub-pair:v1:<instance>:<transport-hints>:<commitment>`; no user content, no key material.
  2. The QR encodes the same expiry as the code path; a stale QR fails as expired.
  3. Scanning requires the camera permission on platforms that gate it; denial falls back to the typed code with an explanation.
  4. The QR is shown only while pairing is armed; leaving the sheet disarms it.
  5. Transport hints are advisory: if the hinted transport fails, pairing retries over another discovered path.
- **Data:** None persisted beyond DISC-031.
- **API and events:** Same events as DISC-032.
- **UI:** Full-screen QR with brightness raise; scanner view with the typed-code fallback link.
- **Repo placement:** `packages/core/src/local-sync/pairing-qr.ts` (`new`), UI `apps/web/app/nearby/pair.tsx` (`new`).
- **Dependencies:** DISC-031, DISC-032, PLAT-043 (camera permission handling).
- **Acceptance:**
  - [ ] A QR scan completes pairing without typing.
  - [ ] Camera denial offers the typed code path.
  - [ ] The payload decodes to no user content fields (unit test on the encoder).
- **Test plan:** Unit tests on encode and decode; two-device scan run.
- **Sources:** Our design. Format limits: QR is a display of the same short commitment, not a data channel.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Scanner and QR screens mirror in RTL; the QR itself is direction-free.

### DISC-034 Trust store and device identity

- **Parent / sub-features:** DISC-031.
- **What it does:** Each device keeps a list of trusted peers with display names, so later syncs need no re-pairing, and the user can see and manage every trusted device.
- **Rules and edge cases:**
  1. The trust list shows instance name, pairing date, last sync and transport history.
  2. A peer whose instance name changed (DISC-003 rename) is matched by `device_id`, not by name.
  3. Trust records are device-local data: they never sync, never join backups, matching the DEVICE_LOCAL_TABLES pattern in `packages/db/src/backup.ts` (existing: `sync_configs`, `focus_bridge`, `online_identity`, `push_subscriptions` are device-local).
  4. Renaming a trusted peer locally (an alias) is stored per device and never sent to the peer.
  5. A trust record with `revoked_at` set is inert: discovery may still show the device, but sync refuses it.
- **Data:** `trusted_peers` (DISC-031) plus `alias` column (`new`).
- **API and events:** `TrustStore.list()`, `.rename(pairId, alias)`, `.revoke(pairId)` (`new`).
- **UI:** Trusted devices settings page with alias editing and revoke.
- **Repo placement:** `packages/db/src/repos/trusted-peers.ts` (`new`), `packages/core/src/local-sync/trust.ts` (`new`).
- **Dependencies:** DISC-031, DISC-035.
- **Acceptance:**
  - [ ] Trust rows are excluded from backup and sync payloads (schema test against the device-local set).
  - [ ] A renamed peer still matches by `device_id`.
- **Test plan:** Unit tests on the store; backup-content test proving exclusion.
- **Sources:** `packages/db/src/backup.ts` DEVICE_LOCAL_TABLES (existing code); design is ours.
- **Baseline:** [~] Device-local exclusion pattern exists; trust store is [ ].
- **Arabic and RTL:** Aliases accept Arabic; the list mirrors in RTL.

### DISC-035 Revocation and its blast radius

- **Parent / sub-features:** DISC-034.
- **What it does:** Either side can revoke a pair. Revocation deletes the key reference, blocks later sessions and tells the peer on next contact that the pair is gone.
- **Rules and edge cases:**
  1. Revocation is local and immediate: no session can start after `revoked_at` is set.
  2. On next contact the peer learns of the revocation through a dedicated handshake result; its own copy of the pair becomes inert too.
  3. Revocation never deletes synced content on either side; it only stops future sync.
  4. A wiped or lost device cannot send its revocation; the surviving side revokes locally and the stale record on the lost device dies with it.
  5. Re-pairing after revocation is allowed and creates a fresh key, per DISC-031 rule 2.
- **Data:** `trusted_peers.revoked_at`; no tombstone propagation into content tables.
- **API and events:** Handshake failure `pair_revoked` on the peer side.
- **UI:** Confirm dialog naming the peer and stating that content stays.
- **Repo placement:** `packages/core/src/local-sync/trust.ts` (`new`).
- **Dependencies:** DISC-034.
- **Acceptance:**
  - [ ] A revoked pair cannot start a session on either side.
  - [ ] Content already synced is untouched by revocation.
- **Test plan:** Unit tests on both-side refusal; manual revoke-then-retry script.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Confirm dialog localized; content-stays wording reviewed in Arabic.

### DISC-036 Pairing failure states

- **Parent / sub-features:** DISC-031.
- **What it does:** Every way pairing can fail has a named state, a plain-language reason and a next action.
- **Rules and edge cases:**
  1. Named failures: `expired`, `locked`, `mismatch` (code wrong), `peer_left` (transport dropped mid-exchange), `unsupported_version` (protocol `v` mismatch from TXT, DISC-008), `permission_denied`, `cancelled`.
  2. Each failure returns the sheet to a safe state with retry or fallback (code to QR, QR to code, BLE to LAN).
  3. `peer_left` mid-confirm wipes all partial state; a half-paired record never persists.
  4. Failures carry no detail that helps an attacker: `mismatch` never says which characters matched.
  5. Repeated failures (proposal: 3 in a row) show the help article link instead of another bare retry.
  6. Five failed code attempts lock the code entry for proposal 5 minutes (DISC-011 sets the attempt budget; the lockout duration is our proposal); the lock applies to entry only, never to the hosting device.
  7. An expired code (five minutes, DISC-011) offers a "get a new code" action; the hosting device can issue a fresh code in one tap.
  8. `peer_left` and `mismatch` read differently to the user: an offline peer says the device went away and retry keeps the same code while it is still valid; a wrong code never implies the peer vanished.
  9. A crypto failure or downgrade attempt (DISC-012) shows a generic failure message with a detailed log line and no retry hint that would help an attacker.
  10. No failure state writes a partial trusted-peer row; completion requires both-side confirmation (DISC-041).
- **Data:** Failure events logged locally with reason codes only (no payload data), into the sync log (LSYN-010).
- **API and events:** The `failed(reason)` event uses the codes above.
- **UI:** One failure screen template with per-reason copy and action.
- **Repo placement:** `packages/core/src/local-sync/pairing.ts` (`new`), UI copy with the i18n catalog (area 13).
- **Dependencies:** DISC-031, DISC-032, LSYN-010.
- **Acceptance:**
  - [ ] Five wrong attempts lock entry for the window.
  - [ ] `peer_left` and `mismatch` copy read differently.
  - [ ] Every code above renders in a UI test page.
  - [ ] `peer_left` leaves no row in `trusted_peers`.
- **Test plan:** Unit tests per failure code; copy review.
- **Sources:** Our design, aligned with the failure catalogue style of `../research/local-discovery-sync-08.md` section 10.
- **Baseline:** [ ] New.
- **Arabic and RTL:** All failure copy localized; reason codes stay in English for support.- **Dependencies:** DISC-031, DISC-012, DISC-041.rust and revocation

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Pairing has no existing implementation and no direct research source beyond the proposal in `../research/local-discovery-sync-08.md` section 12 and the permission models in its sections 5 to 8. Entries here are our design; every number is marked `proposal`. Security uses the existing envelope in `packages/core/src/sync-crypto.ts` (existing). No homemade primitives (LANES.md rule for the encryption lane applies here).

### DISC-031 Pairing model: explicit, human-confirmed, per device pair

- **Parent / sub-features:** DISC-001. Children: DISC-032 code pairing, DISC-033 QR pairing, DISC-034 trust store, DISC-035 revocation.
- **What it does:** Before any sync, the two users confirm the pair on both devices using a short code or a QR scan. Pairing creates a shared session key and a trust record on each device. Discovery alone never syncs anything.
- **Rules and edge cases:**
  1. Pairing needs an explicit action on both devices; a peer found by discovery is only a candidate.
  2. One trust record exists per device pair; re-pairing the same pair replaces the keys and records a new `paired_at`.
  3. Pairing works fully offline on LAN, BLE or Wi-Fi Direct; no server or account is involved.
  4. The pair key is derived from the exchange, stored only on the two devices, and never shown, logged or exported.
  5. Payloads after pairing use the existing E2EE envelope (AES-256-GCM, PBKDF2-SHA256 key derivation, existing `sync-crypto.ts`); the pair secret feeds the passphrase input of `encryptSyncPayload`.
  6. A device pairs with many peers; each pair has its own key.
- **Data:** `trusted_peers` table (`new`, migration 040 or later): `pair_id`, `device_id`, `display_name`, `key_ref` (opaque reference into platform key storage, `new`), `paired_at`, `last_sync_at`, `revoked_at` nullable.
- **API and events:** `PairingController.start(peerId, method)` (`new`); events `awaiting_confirm`, `confirmed`, `failed(reason)`.
- **UI:** Pairing sheet with the code or QR, a countdown, and confirm or cancel on both sides.
- **Repo placement:** `packages/core/src/local-sync/pairing.ts` (`new`), key storage via platform bridges (`new`), UI `apps/web/app/nearby/pair.tsx` (`new`).
- **Dependencies:** DISC-001, DISC-025, LSYN-003.
- **Acceptance:**
  - [ ] No sync session starts without a confirmed pair.
  - [ ] Re-pairing rotates the key and old ciphertext stays readable only with its own key or is re-synced.
  - [ ] The key never appears in logs, exports or backups (DEVICE_LOCAL behavior, see backup.ts pattern).
- **Test plan:** Unit tests on the state machine; two-device manual script on each transport.
- **Sources:** `../research/local-discovery-sync-08.md` sections 7.2 (app-layer security caution) and 12 (proposal); `packages/core/src/sync-crypto.ts` (existing code).
- **Baseline:** [ ] New. `sync-crypto.ts` envelope exists and is reused.
- **Arabic and RTL:** Pairing instructions are localized; codes are digits and unambiguous ASCII letters, printed LTR inside RTL UI.

### DISC-032 Pairing code format, expiry and attempts

- **Parent / sub-features:** DISC-031.
- **What it does:** The code path shows a short human-typable code on one device for entry on the other, with expiry and attempt limits.
- **Rules and edge cases:**
  1. Code format (proposal): 8 characters from an unambiguous alphabet (no 0 or O, no 1 or I), grouped 4-4 with a dash for display.
  2. Expiry (proposal): 120 seconds from display; an expired code requires a fresh tap, never auto-renews silently.
  3. Attempt limit (proposal): 5 wrong entries lock the code; a locked code cannot be retried and must be regenerated.
  4. Codes are single use: a confirmed pair consumes the code at once.
  5. The code is a commitment to the key exchange, not the key itself; knowing the code after confirmation grants nothing.
  6. Both devices show each other's instance name before confirm, so a wrong-peer pairing is visible.
- **Data:** Pairing attempt state in memory only; nothing persisted until `confirmed`.
- **API and events:** `failed(expired)`, `failed(locked)`, `failed(mismatch)` events.
- **UI:** Countdown ring, attempt counter after the first failure, peer name on both screens.
- **Repo placement:** `packages/core/src/local-sync/pairing.ts` (`new`).
- **Dependencies:** DISC-031.
- **Acceptance:**
  - [ ] An expired code is rejected with the expired reason.
  - [ ] Five wrong entries lock the code.
  - [ ] A consumed code cannot confirm a second session.
- **Test plan:** Unit tests on expiry, lockout and single use; manual wrong-code script.
- **Sources:** Our design; numbers are proposals. Security basis: `../research/local-discovery-sync-08.md` section 7.2 caution.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Codes avoid Arabic letters so keyboard layout never matters; helper text is localized.

### DISC-033 QR pairing payload

- **Parent / sub-features:** DISC-031.
- **What it does:** One device shows a QR code the other scans, carrying the same commitment as the typed code plus connection hints, so pairing skips typing.
- **Rules and edge cases:**
  1. Payload (proposal): a compact URI `lhub-pair:v1:<instance>:<transport-hints>:<commitment>`; no user content, no key material.
  2. The QR encodes the same expiry as the code path; a stale QR fails as expired.
  3. Scanning requires the camera permission on platforms that gate it; denial falls back to the typed code with an explanation.
  4. The QR is shown only while pairing is armed; leaving the sheet disarms it.
  5. Transport hints are advisory: if the hinted transport fails, pairing retries over another discovered path.
- **Data:** None persisted beyond DISC-031.
- **API and events:** Same events as DISC-032.
- **UI:** Full-screen QR with brightness raise; scanner view with the typed-code fallback link.
- **Repo placement:** `packages/core/src/local-sync/pairing-qr.ts` (`new`), UI `apps/web/app/nearby/pair.tsx` (`new`).
- **Dependencies:** DISC-031, DISC-032, PLAT-043 (camera permission handling).
- **Acceptance:**
  - [ ] A QR scan completes pairing without typing.
  - [ ] Camera denial offers the typed code path.
  - [ ] The payload decodes to no user content fields (unit test on the encoder).
- **Test plan:** Unit tests on encode and decode; two-device scan run.
- **Sources:** Our design. Format limits: QR is a display of the same short commitment, not a data channel.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Scanner and QR screens mirror in RTL; the QR itself is direction-free.

### DISC-034 Trust store and device identity

- **Parent / sub-features:** DISC-031.
- **What it does:** Each device keeps a list of trusted peers with display names, so later syncs need no re-pairing, and the user can see and manage every trusted device.
- **Rules and edge cases:**
  1. The trust list shows instance name, pairing date, last sync and transport history.
  2. A peer whose instance name changed (DISC-003 rename) is matched by `device_id`, not by name.
  3. Trust records are device-local data: they never sync, never join backups, matching the DEVICE_LOCAL_TABLES pattern in `packages/db/src/backup.ts` (existing: `sync_configs`, `focus_bridge`, `online_identity`, `push_subscriptions` are device-local).
  4. Renaming a trusted peer locally (an alias) is stored per device and never sent to the peer.
  5. A trust record with `revoked_at` set is inert: discovery may still show the device, but sync refuses it.
- **Data:** `trusted_peers` (DISC-031) plus `alias` column (`new`).
- **API and events:** `TrustStore.list()`, `.rename(pairId, alias)`, `.revoke(pairId)` (`new`).
- **UI:** Trusted devices settings page with alias editing and revoke.
- **Repo placement:** `packages/db/src/repos/trusted-peers.ts` (`new`), `packages/core/src/local-sync/trust.ts` (`new`).
- **Dependencies:** DISC-031, DISC-035.
- **Acceptance:**
  - [ ] Trust rows are excluded from backup and sync payloads (schema test against the device-local set).
  - [ ] A renamed peer still matches by `device_id`.
- **Test plan:** Unit tests on the store; backup-content test proving exclusion.
- **Sources:** `packages/db/src/backup.ts` DEVICE_LOCAL_TABLES (existing code); design is ours.
- **Baseline:** [~] Device-local exclusion pattern exists; trust store is [ ].
- **Arabic and RTL:** Aliases accept Arabic; the list mirrors in RTL.

### DISC-035 Revocation and its blast radius

- **Parent / sub-features:** DISC-034.
- **What it does:** Either side can revoke a pair. Revocation deletes the key reference, blocks later sessions and tells the peer on next contact that the pair is gone.
- **Rules and edge cases:**
  1. Revocation is local and immediate: no session can start after `revoked_at` is set.
  2. On next contact the peer learns of the revocation through a dedicated handshake result; its own copy of the pair becomes inert too.
  3. Revocation never deletes synced content on either side; it only stops future sync.
  4. A wiped or lost device cannot send its revocation; the surviving side revokes locally and the stale record on the lost device dies with it.
  5. Re-pairing after revocation is allowed and creates a fresh key, per DISC-031 rule 2.
- **Data:** `trusted_peers.revoked_at`; no tombstone propagation into content tables.
- **API and events:** Handshake failure `pair_revoked` on the peer side.
- **UI:** Confirm dialog naming the peer and stating that content stays.
- **Repo placement:** `packages/core/src/local-sync/trust.ts` (`new`).
- **Dependencies:** DISC-034.
- **Acceptance:**
  - [ ] A revoked pair cannot start a session on either side.
  - [ ] Content already synced is untouched by revocation.
- **Test plan:** Unit tests on both-side refusal; manual revoke-then-retry script.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Confirm dialog localized; content-stays wording reviewed in Arabic.

### DISC-036 Pairing failure states

- **Parent / sub-features:** DISC-031.
- **What it does:** Every way pairing can fail has a named state, a plain-language reason and a next action.
- **Rules and edge cases:**
  1. Named failures: `expired`, `locked`, `mismatch` (code wrong), `peer_left` (transport dropped mid-exchange), `unsupported_version` (protocol `v` mismatch from TXT, DISC-008), `permission_denied`, `cancelled`.
  2. Each failure returns the sheet to a safe state with retry or fallback (code to QR, QR to code, BLE to LAN).
  3. `peer_left` mid-confirm wipes all partial state; a half-paired record never persists.
  4. Failures carry no detail that helps an attacker: `mismatch` never says which characters matched.
  5. Repeated failures (proposal: 3 in a row) show the help article link instead of another bare retry.
  6. Five failed code attempts lock the code entry for proposal 5 minutes (DISC-011 sets the attempt budget; the lockout duration is our proposal); the lock applies to entry only, never to the hosting device.
  7. An expired code (five minutes, DISC-011) offers a "get a new code" action; the hosting device can issue a fresh code in one tap.
  8. `peer_left` and `mismatch` read differently to the user: an offline peer says the device went away and retry keeps the same code while it is still valid; a wrong code never implies the peer vanished.
  9. A crypto failure or downgrade attempt (DISC-012) shows a generic failure message with a detailed log line and no retry hint that would help an attacker.
  10. No failure state writes a partial trusted-peer row; completion requires both-side confirmation (DISC-041).
- **Data:** Failure events logged locally with reason codes only (no payload data), into the sync log (LSYN-010).
- **API and events:** The `failed(reason)` event uses the codes above.
- **UI:** One failure screen template with per-reason copy and action.
- **Repo placement:** `packages/core/src/local-sync/pairing.ts` (`new`), UI copy with the i18n catalog (area 13).
- **Dependencies:** DISC-031, DISC-032, LSYN-010.
- **Acceptance:**
  - [ ] Every code above renders in a UI test page.
  - [ ] `peer_left` leaves no row in `trusted_peers`.
- **Test plan:** Unit tests per failure code; copy review.
- **Sources:** Our design, aligned with the failure catalogue style of `../research/local-discovery-sync-08.md` section 10.
- **Baseline:** [ ] New.
- **Arabic and RTL:** All failure copy localized; reason codes stay in English for support.
