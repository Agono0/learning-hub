# 26. Local sync: Bluetooth Low Energy transport

**Status:** reachable - `apps/web/src/platform/permissions.ts` exists and the import graph reaches it; `packages/core/tests/local-sync-session.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/local-discovery-sync-08.md` section 7 (Android Bluetooth permissions and BLE overview pages, CC-BY, retrieved 2026-11-29; summarized). Bluetooth SIG specification text was not read (terms limit non-member use); SIG-level timing and field semantics are `unverified` wherever they would matter. BLE is the low-bandwidth, no-network transport for presence, pairing handshakes and small change sets.

### DISC-021 BLE permission matrix by Android version

- **Parent / sub-features:** DISC-001. Children: DISC-022 roles, DISC-023 GATT profile, DISC-024 payload sizing.
- **What it does:** Declares and requests Bluetooth permissions that match the device's Android version and the app's target SDK, using the smallest set that covers scan, advertise and connect.
- **Rules and edge cases:**
  1. Targeting Android 12 (API 31)+: declare `BLUETOOTH_SCAN` to look for devices, `BLUETOOTH_ADVERTISE` to be discoverable, `BLUETOOTH_CONNECT` to talk to paired devices; all three are runtime permissions shown under the system Nearby devices dialog.
  2. Keep legacy `BLUETOOTH` and `BLUETOOTH_ADMIN` with `maxSdkVersion="30"` so older devices get only what they need.
  3. `ACCESS_FINE_LOCATION` is declared only if scan results are used to derive physical location; otherwise it carries `maxSdkVersion="30"` and `BLUETOOTH_SCAN` carries `usesPermissionFlags="neverForLocation"`.
  4. Setting `neverForLocation` filters some BLE beacons out of scan results (documented consequence); the app accepts that loss and never derives location from scans.
  5. Android 11 and lower: `BLUETOOTH` plus `ACCESS_FINE_LOCATION` are runtime requirements; Android 10/11 background service discovery also needs `ACCESS_BACKGROUND_LOCATION`.
  6. The alternative Companion Device Manager path (Android 8.0+) scans without location permission and shows a system pairing UI; it is the fallback when the user refuses the permission set.
  7. Normal and dangerous permissions are listed separately in the manifest review doc, per the research caveat.
- **Data:** Permission states feed `PermissionSnapshot` (existing `apps/web/src/platform/permissions.ts`, extend).
- **API and events:** Revocation mid-scan stops the scan and emits `failed(permission_revoked)`.
- **UI:** Rationale sheet before the Nearby devices prompt; Denied state with settings path.
- **Repo placement:** `apps/native/src-tauri/gen/android` manifest (`new` entries), bridge `apps/web/src/platform/ble.ts` (`new`).
- **Dependencies:** DISC-014, DISC-010.
- **Acceptance:**
  - [ ] The manifest matches the matrix per API level, including `maxSdkVersion` bounds.
  - [ ] `neverForLocation` is set and the app never derives location from scans.
  - [ ] Denial degrades to LAN-only with a visible explanation.
- **Test plan:** Emulator matrix at API 29, 30, 31 and 33; manifest lint.
- **Sources:** `../research/local-discovery-sync-08.md` section 7.1 (verified).
- **Baseline:** [ ] New.
- **Arabic and RTL:** Rationale text localized; system dialogs follow the OS locale.

### DISC-022 BLE roles: central, peripheral, GATT client and server

- **Parent / sub-features:** DISC-021.
- **What it does:** Each sync session over BLE picks explicit roles. The device that initiates scans (central); the device that offers the service advertises (peripheral). GATT client and server roles are assigned per data need, independent of central and peripheral.
- **Rules and edge cases:**
  1. Two peripherals cannot talk to each other, and neither can two centrals (documented constraint); the picker in DISC-020 must never select BLE when both devices only advertise.
  2. Central scans for advertisements; peripheral advertises; the Android platform supports the central role for discovery and data exchange.
  3. GATT client sends requests; GATT server fulfills them; a phone can be central and GATT server at once where the platform allows.
  4. Role assignment is recorded on the session for diagnostics (`role: central|peripheral`, `gatt: client|server`).
  5. A role conflict (both devices want central-only) surfaces as a clear failure with the suggestion to use LAN, never as a hang.
- **Data:** `sync_sessions.role`, `sync_sessions.gatt_role` (`new`).
- **API and events:** `BleBridge.connect(peerId, role)` (`new`).
- **UI:** Session detail shows roles for support diagnostics.
- **Repo placement:** `apps/native` Kotlin plugin (`new`), session logic `packages/core/src/local-sync/session.ts` (`new`).
- **Dependencies:** DISC-021, LSYN-002.
- **Acceptance:**
  - [ ] A central-only versus central-only attempt fails with the LAN suggestion.
  - [ ] Role fields are recorded on every BLE session.
- **Test plan:** Unit tests on role negotiation; two-device manual run.
- **Sources:** `../research/local-discovery-sync-08.md` section 7.2 (verified).
- **Baseline:** [ ] New.
- **Arabic and RTL:** No direction-specific behavior.

### DISC-023 GATT service layout for sync

- **Parent / sub-features:** DISC-022.
- **What it does:** The sync payload travels over one GATT service with a small set of characteristics, each identified by a 128-bit UUID, keeping BLE transfers structured and versioned.
- **Rules and edge cases:**
  1. One service UUID for learning-hub sync (proposal, generated once and recorded); characteristics: `handshake`, `manifest`, `chunk`, `ack`, `error`.
  2. A characteristic holds one value plus zero or more descriptors; descriptors carry human-readable descriptions and acceptable ranges for diagnostics.
  3. All UUIDs are 128-bit and app-assigned; no SIG-assigned 16-bit UUIDs are used (SIG specification text not read, `unverified`; app-assigned UUIDs avoid any claim).
  4. The `handshake` characteristic carries protocol version and the pairing proof (DISC-041), never plaintext user data.
  5. Characteristic versioning rides in the handshake, so a peer with an older layout negotiates down or refuses clearly.
- **Data:** UUID constants in code (`new`); no database tables.
- **API and events:** None new beyond the bridge.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/ble-gatt.ts` (`new`), Android implementation in the Kotlin plugin (`new`).
- **Dependencies:** DISC-022, DISC-041.
- **Acceptance:**
  - [ ] The characteristic set matches the table above.
  - [ ] A version-mismatched peer is refused with a clear reason.
- **Test plan:** Unit tests on negotiation; two-device run capturing the GATT exchange.
- **Sources:** `../research/local-discovery-sync-08.md` sections 7.2 and 11 (GATT and ATT structure verified; SIG-level detail unverified and avoided).
- **Baseline:** [ ] New.
- **Arabic and RTL:** Descriptor text is English for diagnostics; no user-facing direction behavior.

### DISC-024 BLE payload sizing and when to avoid BLE

- **Parent / sub-features:** DISC-022.
- **What it does:** BLE carries only small payloads: pairing handshakes, presence and change manifests under a threshold. Bulk data moves over LAN or Wi-Fi Direct.
- **Rules and edge cases:**
  1. ATT is the layer under GATT and moves short attribute values; large transfers over BLE are slow and fragile, so the picker caps BLE payloads (proposal: 64 KB total per session).
  2. A change set over the threshold triggers transport escalation to LAN or Wi-Fi Direct when available (DISC-020).
  3. When no faster transport exists, the session chunks the payload with per-chunk acknowledgements and resume (LSYN-004), and the UI warns that transfer will be slow.
  4. Chunk size is negotiated in the handshake and recorded on the session; the default is conservative (proposal: 512 bytes application payload per chunk).
  5. SIG-level MTU negotiation behavior is `unverified` (specification text not read); the app never assumes a specific MTU.
- **Data:** `sync_sessions.bytes_in`, `bytes_out`, `chunk_size` (`new`).
- **API and events:** `chunk` and `ack` events drive the progress UI.
- **UI:** Progress bar with chunk count; slow-transfer warning over BLE.
- **Repo placement:** `packages/core/src/local-sync/ble-gatt.ts` (`new`).
- **Dependencies:** DISC-020, DISC-023, LSYN-004.
- **Acceptance:**
  - [ ] Payloads over threshold escalate transports when possible.
  - [ ] A BLE-only large transfer resumes after a drop without restarting from zero.
- **Test plan:** Unit tests on chunking; manual BLE-only transfer of a payload just over threshold.
- **Sources:** `../research/local-discovery-sync-08.md` sections 7.2 and 11 (structure verified; thresholds are our proposals).
- **Baseline:** [ ] New.
- **Arabic and RTL:** No direction-specific behavior.

### DISC-025 BLE app-layer security requirement

- **Parent / sub-features:** DISC-021.
- **What it does:** Every BLE-carried sync payload is encrypted at the app layer, because platform pairing does not isolate the data from other apps on the device.
- **Rules and edge cases:**
  1. The platform documentation states that data communicated between paired BLE devices is accessible to all apps on the user's device; app-layer encryption is therefore mandatory, not optional.
  2. The payload uses the existing E2EE envelope (`encryptSyncPayload` in `packages/core/src/sync-crypto.ts`, existing) with the session key from pairing (DISC-041).
  3. No plaintext record, natural key or tombstone ever appears in a BLE characteristic.
  4. A peer that cannot complete the encrypted handshake is refused; there is no plaintext fallback mode.
- **Data:** None new; envelope format is `EncryptedSyncEnvelope` (existing schema).
- **API and events:** Handshake failure emits `failed(encryption)` and ends the session.
- **UI:** Lock badge on BLE sessions in the session detail.
- **Repo placement:** `packages/core/src/local-sync/ble-gatt.ts` (`new`) calling `packages/core/src/sync-crypto.ts` (existing).
- **Dependencies:** DISC-023, DISC-041, LSYN-003.
- **Acceptance:**
  - [ ] A packet capture of a BLE session shows no plaintext sync fields.
  - [ ] A peer without the session key cannot complete a handshake.
- **Test plan:** Unit tests on the envelope path; capture inspection on a manual run.
- **Sources:** `../research/local-discovery-sync-08.md` section 7.2 security caution (verified).
- **Baseline:** [~] The E2EE envelope exists (`sync-crypto.ts`); BLE carriage is [ ].
- **Arabic and RTL:** No direction-specific behavior.
