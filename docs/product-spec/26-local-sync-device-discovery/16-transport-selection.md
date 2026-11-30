# 26. Local sync: transport selection

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per transport decision. Discovery mechanics are DISC-022 and DISC-023; these entries cover picking and falling back between transports for sync sessions.

### LSYN-042 Transport selection order

- **Parent / sub-features:** DISC-022.
- **What it does:** Picks the transport for a sync session between two discovered devices.
- **Rules and edge cases:**
  1. Preference order: local network (Wi-Fi or wired) first, then Wi-Fi Aware or Wi-Fi Direct, then BLE last; the order is fixed, not configurable in v1 (new rule).
  2. Selection uses the transports both sides advertise in discovery metadata (DISC-008); a session never starts on a transport one side did not advertise.
  3. Local sync never falls back to an internet relay; when no local transport works, the session fails with a named error and cloud sync remains the path (new rule).
  4. The chosen transport is recorded on the session for the diagnostics log (LSYN-039).
- **Data:** Transport field on the session record (`new`).
- **API and events:** Session events carry the transport.
- **UI:** None directly; the indicator can show the transport icon.
- **Repo placement:** `packages/core/src/local-sync/transport.ts` (`new`).
- **Dependencies:** DISC-008, DISC-022.
- **Acceptance:**
  - [ ] No internet fallback exists in code.
  - [ ] Selection respects both sides' advertised transports.
- **Test plan:** Selection matrix tests.
- **Sources:** `../research/local-discovery-sync-08.md` sections 3 and 5 (verified transport basis); order is our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-043 BLE transport rules

- **Parent / sub-features:** LSYN-042, DISC-023.
- **What it does:** When BLE carries a session, how it behaves.
- **Rules and edge cases:**
  1. BLE carries pairing handshakes and small metadata only; bulk item transfer over BLE is refused with a hint to join the same network (new rule; BLE throughput makes bulk sync a bad experience).
  2. Payloads chunk to the negotiated MTU; chunk size is measured per connection, never assumed (unverified: implement against the platform BLE APIs and record the measured limits).
  3. A BLE session that needs bulk transfer triggers the same-network hint exactly once per session.
  4. BLE sessions obey the same authentication and encryption as LAN sessions (DISC-012); transport choice never weakens security.
- **Data:** None new.
- **API and events:** As LSYN-042.
- **UI:** Same-network hint.
- **Repo placement:** `packages/core/src/local-sync/ble.ts` (`new`).
- **Dependencies:** DISC-012, DISC-023, LSYN-042.
- **Acceptance:**
  - [ ] Bulk transfer over BLE is refused with the hint.
  - [ ] Auth requirements are identical on every transport.
- **Test plan:** BLE handshake test; refusal test.
- **Sources:** `../research/local-discovery-sync-08.md` sections 3.2 and 5.1 (verified BLE basis); MTU numbers unverified until measured.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Hint localized.

### LSYN-044 Wi-Fi Aware and Wi-Fi Direct transport

- **Parent / sub-features:** LSYN-042, DISC-022.
- **What it does:** Device-to-device Wi-Fi sessions when no shared network exists.
- **Rules and edge cases:**
  1. Android 8.0 and later may use Wi-Fi Aware when both devices support it; support is detected at runtime, never assumed from the OS version (research section 3.2; verified basis).
  2. Wi-Fi Direct is the fallback when Aware is absent; group formation prompts are shown with explanation copy before the OS dialog (new rule).
  3. These transports are Android-only in v1; other platforms skip to the BLE branch of the selection order (LSYN-042).
  4. A formed connection is torn down when the session ends; no persistent group is left behind (new rule).
- **Data:** Capability flags per session.
- **API and events:** As LSYN-042.
- **UI:** Explanation sheet before the OS prompt.
- **Repo placement:** `packages/core/src/local-sync/wifi-direct.ts` (`new`), Android bridge (`unknown`: confirm module path).
- **Dependencies:** DISC-022, LSYN-042.
- **Acceptance:**
  - [ ] Support is detected, not assumed.
  - [ ] No group persists after the session.
- **Test plan:** Two-device Aware and Direct walks.
- **Sources:** `../research/local-discovery-sync-08.md` section 3.2 (verified basis).
- **Baseline:** [ ] New.
- **Arabic and RTL:** Explanation localized.

### LSYN-045 Transport failure and mid-session drop

- **Parent / sub-features:** LSYN-042, LSYN-011.
- **What it does:** What happens when a transport fails before or during a session.
- **Rules and edge cases:**
  1. A failure before any byte moves retries on the next transport in the preference order automatically, once per transport (new rule).
  2. A mid-session drop pauses and resumes per LSYN-011 on the same transport; switching transports mid-session is out of scope for v1 (new rule).
  3. Exhausting all transports ends the session with a named error listing what was tried (new rule).
  4. Every transport failure logs the stage and transport to the diagnostics log (LSYN-039).
- **Data:** None new.
- **API and events:** Session failure events with transport.
- **UI:** Error per LSYN-037.
- **Repo placement:** `packages/core/src/local-sync/transport.ts` (`new`).
- **Dependencies:** LSYN-011, LSYN-042, LSYN-037.
- **Acceptance:**
  - [ ] Pre-transfer failure tries each transport once.
  - [ ] Mid-session drops never switch transports silently.
- **Test plan:** Failure injection per transport.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Error copy localized.
