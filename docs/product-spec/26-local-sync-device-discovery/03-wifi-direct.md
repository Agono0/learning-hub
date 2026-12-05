# 26. Local sync: Wi-Fi Direct transport (Android)

**Status:** reachable - `apps/web/src/platform/permissions.ts` exists and the import graph reaches it; `packages/core/tests/local-sync-session.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/local-discovery-sync-08.md` section 6 (Android Wi-Fi Direct page, CC-BY, retrieved 2026-11-29; summarized). Wi-Fi Direct is the high-bandwidth transport for large first-sync payloads between two Android devices, where LAN is unavailable. No code exists today; all entries are new design over documented platform behavior.

### DISC-016 Wi-Fi Direct permission set

- **Parent / sub-features:** DISC-001. Children: DISC-017 discovery, DISC-018 connect, DISC-019 group ownership.
- **What it does:** Declares and requests the exact permissions Wi-Fi Direct needs, split by Android version, and handles the system location-mode requirement.
- **Rules and edge cases:**
  1. Required declarations: `ACCESS_FINE_LOCATION` (with `maxSdkVersion="32"` when the app does not derive location from Wi-Fi), `CHANGE_WIFI_STATE`, `ACCESS_WIFI_STATE`, `INTERNET`.
  2. Targeting Android 13 (API 33) or higher also requires `NEARBY_WIFI_DEVICES`; add `usesPermissionFlags="neverForLocation"` only when the app never derives location from Wi-Fi APIs.
  3. System location mode must be on for `discoverPeers`, `discoverServices` and `requestPeers`; when it is off, the app shows a dedicated explanation and a settings shortcut instead of a failed scan.
  4. Dangerous permissions in this set are requested in context (opening the Wi-Fi Direct path), never at first launch.
  5. Denial of any one permission disables the Wi-Fi Direct transport only; LAN and BLE paths stay available.
- **Data:** Permission states feed the existing `PermissionSnapshot` in `apps/web/src/platform/permissions.ts` (existing, extend).
- **API and events:** Permission revocation mid-session tears down the transport and emits `failed(permission_revoked)`.
- **UI:** Location-mode-off notice with a settings deep link; per-transport availability badges.
- **Repo placement:** `apps/native/src-tauri/gen/android` manifest (`new` entries), bridge `apps/web/src/platform/wifi-direct.ts` (`new`).
- **Dependencies:** DISC-014.
- **Acceptance:**
  - [ ] The manifest set matches the table above with the documented flags.
  - [ ] Location mode off yields the explanation state, not an error code alone.
  - [ ] Wi-Fi Direct denial never disables LAN discovery.
- **Test plan:** Manifest lint; emulator runs at API 29, 32 and 33 with each permission denied in turn.
- **Sources:** `../research/local-discovery-sync-08.md` section 6.1 (verified).
- **Baseline:** [ ] New.
- **Arabic and RTL:** Rationale text localized; system dialogs follow the OS locale.

### DISC-017 Wi-Fi Direct peer discovery and broadcast model

- **Parent / sub-features:** DISC-016.
- **What it does:** Finds nearby Wi-Fi Direct peers through the broadcast-driven `WifiP2pManager` model and keeps the peer list current.
- **Rules and edge cases:**
  1. `discoverPeers` only initiates discovery; its success callback means the process started, never that peers exist.
  2. The peer list arrives through `PeerListListener.onPeersAvailable`; the app requests the list after each `WIFI_P2P_PEERS_CHANGED_ACTION` broadcast.
  3. `WIFI_P2P_STATE_CHANGED_ACTION` carries whether Wi-Fi Direct is enabled; when disabled, the transport shows as unavailable with an explanation.
  4. From Android 10, `WIFI_P2P_CONNECTION_CHANGED_ACTION` and `WIFI_P2P_THIS_DEVICE_CHANGED_ACTION` are not sticky; the app reads current state with the getters at initialization, never from a stale cached broadcast.
  5. The broadcast receiver registers in `onResume` and unregisters in `onPause`; a leaked receiver is a bug.
  6. Discovery stays active until a connection is initiated or a group forms; the app stops it explicitly when the Nearby sheet closes.
- **Data:** Peer rows reuse `discovered_peers` with `transport = wifi_direct`.
- **API and events:** `WifiDirectBridge.discover()` (`new`); emits the shared `found`, `lost`, `failed(code)` events.
- **UI:** Transport badge Wi-Fi Direct on peer rows; unavailable state when the radio or permission is missing.
- **Repo placement:** `apps/native` Kotlin plugin (`new`), bridge `apps/web/src/platform/wifi-direct.ts` (`new`).
- **Dependencies:** DISC-016, DISC-010.
- **Acceptance:**
  - [ ] Initiation success never renders as peers found.
  - [ ] Fresh state is read at initialization on Android 10+.
  - [ ] No receiver leaks across pause and resume cycles (asserted in test).
- **Test plan:** Emulator integration tests; unit tests on broadcast-to-state mapping.
- **Sources:** `../research/local-discovery-sync-08.md` sections 6.2 and 6.3 (verified).
- **Baseline:** [ ] New.
- **Arabic and RTL:** Device names render verbatim; system UI owns its own localization.

### DISC-018 Wi-Fi Direct connect flow

- **Parent / sub-features:** DISC-017.
- **What it does:** Connects to a chosen peer with WPS push-button configuration and reports real connection state through the info listener, not the initiation callback.
- **Rules and edge cases:**
  1. `connect(channel, config, listener)` takes `deviceAddress` copied from the chosen `WifiP2pDevice`; the sample-level default is `WpsInfo.PBC`.
  2. The connect `ActionListener` reports initiation only; the outcome arrives through `ConnectionInfoListener`. The UI never treats initiation success as connected.
  3. After negotiation, `WifiP2pInfo` gives `groupFormed`, `isGroupOwner` and `groupOwnerAddress`; sockets open against the group owner address.
  4. A device without Wi-Fi Direct support can join only with the group passphrase, read through `requestGroupInfo()`; the app never logs or persists that passphrase.
  5. Failed or cancelled connects return the peer row to a connectable state with the failure reason.
- **Data:** `sync_sessions` row created on `groupFormed` (see LSYN-002): `peer_id`, `transport`, `state connecting|connected|failed`, `started_at`.
- **API and events:** `WifiDirectBridge.connect(peerId)`; emits session states.
- **UI:** Connect progress sheet with the true states: initiating, negotiating, connected, failed (with reason).
- **Repo placement:** Same bridge files as DISC-017 (`new`); session logic in `packages/core/src/local-sync/session.ts` (`new`).
- **Dependencies:** DISC-017, LSYN-002.
- **Acceptance:**
  - [ ] UI distinguishes initiation from connected.
  - [ ] Group passphrase is shown only on screen and never written to disk or logs.
  - [ ] A cancelled connect leaves no half-open session row.
- **Test plan:** Two-emulator connect matrix; unit tests on session state transitions.
- **Sources:** `../research/local-discovery-sync-08.md` section 6.3 (verified).
- **Baseline:** [ ] New.
- **Arabic and RTL:** No direction-specific behavior.

### DISC-019 Wi-Fi Direct group ownership and WPA2

- **Parent / sub-features:** DISC-018.
- **What it does:** One device becomes group owner and accepts socket connections; the link is WPA2-encrypted by the platform, and app-layer encryption (LSYN-003) still applies on top.
- **Rules and edge cases:**
  1. Group owner selection is negotiated by the platform from power management, UI and service capabilities; the app reads the outcome, it does not assume ownership.
  2. The group owner runs the listening socket; clients connect to `groupOwnerAddress`.
  3. WPA2 protects the link (the platform page notes some ad-hoc modes offer only WEP, and Android does not support Wi-Fi ad-hoc mode, so ad-hoc paths are out of scope).
  4. Platform link encryption does not replace the app-layer E2EE envelope; payload encryption is independent of transport (LSYN-003).
  5. Group teardown on session end is explicit; a stale group would hold the radio and block later connections.
- **Data:** `sync_sessions.transport = wifi_direct`, `role: owner|client`.
- **API and events:** None new beyond DISC-018.
- **UI:** Role shown in the session detail (owner or client) for support diagnostics.
- **Repo placement:** `packages/core/src/local-sync/session.ts` (`new`).
- **Dependencies:** DISC-018, LSYN-003.
- **Acceptance:**
  - [ ] Either device can end up owner and sync still completes.
  - [ ] Group teardown is verified after each session in tests.
- **Test plan:** Two-emulator matrix with forced ownership both ways.
- **Sources:** `../research/local-discovery-sync-08.md` section 6 preamble and 6.3 (verified).
- **Baseline:** [ ] New.
- **Arabic and RTL:** No direction-specific behavior.

### DISC-020 Wi-Fi Direct scope and fallbacks

- **Parent / sub-features:** DISC-016.
- **What it does:** Wi-Fi Direct is an optional transport flavor. Where it is missing (old devices, iOS, desktop), the product degrades to LAN or BLE without dead UI.
- **Rules and edge cases:**
  1. Feature detection runs at bridge init; unsupported devices hide the transport chip rather than showing an error.
  2. Android does not support Wi-Fi ad-hoc mode; no ad-hoc fallback is offered or implied.
  3. When both LAN and Wi-Fi Direct can reach a peer, LAN wins for stability (proposal), and the session records which transport carried it.
  4. Wi-Fi Direct range exceeds Bluetooth range (stated positioning on the platform page); it is the preferred path for payloads over the BLE threshold (DISC-024).
- **Data:** Capability record per device in `peer_identity.caps` (from TXT `caps` key, DISC-008).
- **API and events:** None new.
- **UI:** Transport picker only appears when more than one transport is viable.
- **Repo placement:** `packages/core/src/local-sync/transport-picker.ts` (`new`).
- **Dependencies:** DISC-016, DISC-017, DISC-024.
- **Acceptance:**
  - [ ] Unsupported devices show no Wi-Fi Direct affordance.
  - [ ] LAN is chosen over Wi-Fi Direct when both are viable.
- **Test plan:** Unit tests on the picker; emulator with Wi-Fi Direct disabled.
- **Sources:** `../research/local-discovery-sync-08.md` section 6 preamble (verified).
- **Baseline:** [ ] New.
- **Arabic and RTL:** No direction-specific behavior.
