# 26. Local sync: Apple local network privacy and Multipeer path

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/local-discovery-sync-08.md` section 8 (Apple TN3179 and the Multipeer Connectivity index, retrieved 2026-11-29; license unknown, so behavior is summarized, never quoted). These entries cover iOS, iPadOS and macOS discovery privileges and the Apple transport path. Nothing here is tested on Apple hardware; the simulator caveat below applies to our own test plan.

### DISC-026 Apple local network privilege states

- **Parent / sub-features:** DISC-001. Children: DISC-027 Info.plist declarations, DISC-028 operation matrix, DISC-029 Multipeer.
- **What it does:** On Apple platforms, any local network operation needs a per-app privilege with three states (undetermined, allowed, denied). The app maps every discovery and sync action onto these states.
- **Rules and edge cases:**
  1. Undetermined is the starting state; the first local network operation triggers the system alert.
  2. Allowed applies to later operations without re-prompting; denied blocks the operation.
  3. Users change the state in Settings, Privacy and Security, Local Network; the app offers a deep link to Settings from its Denied state.
  4. The system may deny the operation before the user answers the alert, so networking calls must wait for connectivity or retry, never fail permanently on the first attempt.
  5. Device managers cannot configure this privilege through MDM; managed devices get the same prompts as personal ones.
  6. Platform coverage: iOS 14+, iPadOS 14+, macOS 15+, visionOS 1+; not tvOS, not watchOS.
  7. A background operation while undetermined is denied without showing the alert and the decision is not recorded; the next foreground operation prompts as if first. Discovery never auto-starts from a background context.
- **Data:** Privilege state mirrored into `PermissionSnapshot` (existing, extend with `local_network`).
- **API and events:** Denial emits `failed(permission_denied)` on the discovery stream.
- **UI:** Denied state with explanation and Settings path (DISC-010 rule 3).
- **Repo placement:** `apps/native` iOS target (`new` code), bridge `apps/web/src/platform/local-network.ts` (`new`).
- **Dependencies:** DISC-010, DISC-014.
- **Acceptance:**
  - [ ] First foreground use triggers exactly one system alert.
  - [ ] Background start attempts never consume the prompt.
  - [ ] Denial lands on the Denied state with a working Settings deep link.
- **Test plan:** Manual on-device script (the simulator does not support local network privacy); unit tests on state mapping with a mocked bridge.
- **Sources:** `../research/local-discovery-sync-08.md` sections 8.1 and 8.4 (summarized from TN3179; verified retrieval, license unknown).
- **Baseline:** [ ] New.
- **Arabic and RTL:** The alert and Settings entry are system-provided and localized by the OS; Arabic alert strings were not observed and are marked `unverified`.

### DISC-027 Apple declarations: usage description, Bonjour services, multicast entitlement

- **Parent / sub-features:** DISC-026.
- **What it does:** The iOS and macOS bundles declare the usage description, the Bonjour service types and, on iOS, the multicast entitlement that discovery needs.
- **Rules and edge cases:**
  1. `NSLocalNetworkUsageDescription` explains why the app uses the local network, in plain words, localized.
  2. `NSBonjourServices` lists every Bonjour service type the app registers or browses, including the sync type `_learninghub-sync._tcp` (proposal).
  3. iOS multicast send and receive requires the `.networking.multicast` entitlement; macOS does not require it.
  4. The entitlement is also required for working with arbitrary Bonjour service types and for browsing all advertised types; the app declares only its own types where possible.
  5. Missing declarations produce an immediate failure at the operation; the build checklist (`new`) verifies all three declarations before release.
- **Data:** None.
- **API and events:** None.
- **UI:** None direct.
- **Repo placement:** `apps/native/src-tauri/gen/apple` project files (`new` entries); release checklist under `docs/` (`new`).
- **Dependencies:** DISC-026.
- **Acceptance:**
  - [ ] The bundle declares all three items on iOS and the two Info.plist items on macOS.
  - [ ] The usage description string is localized for every shipped locale.
- **Test plan:** Build-time plist lint test; manual entitlement check on a device build.
- **Sources:** `../research/local-discovery-sync-08.md` section 8.1 (summarized; verified retrieval).
- **Baseline:** [ ] New.
- **Arabic and RTL:** The usage description has an Arabic localization written by a human reviewer, not machine-only.

### DISC-028 What counts as a local network operation (Apple matrix)

- **Parent / sub-features:** DISC-026.
- **What it does:** The Apple platform decides per operation whether the privilege applies. The app's networking layer is designed so every operation that needs the privilege happens after it is granted, and operations that do not need it stay unblocked.
- **Rules and edge cases:**
  1. Needs the privilege: outgoing TCP, UDP unicast send, UDP multicast or broadcast send, connecting a UDP socket, receiving UDP multicast or broadcast, resolving a `.local` name, and all Bonjour register, browse and resolve operations.
  2. Does not need it: listening for or accepting incoming TCP, receiving incoming UDP unicast, and resolving non-local names through the system resolver.
  3. Exceptions: traffic to a local DNS server or local proxy, and traffic from `WKWebView`, `SFSafariViewController` and Safari, do not require the privilege.
  4. High-level services that use Bonjour internally (AirPlay, UIKit printing, DeviceDiscoveryUI, AccessorySetupKit) do not require it; the app does not rely on these for sync.
  5. The checks sit in the networking stack, so they apply to Network framework, BSD sockets, `URLSession` and anything built on them; there is no API choice that dodges them.
  6. Design consequence: the sync listener (incoming TCP) can start before the privilege is granted, but advertising, browsing and outbound connects wait for the allowed state.
- **Data:** None.
- **API and events:** None new.
- **UI:** None direct; the privilege gate explains why inbound-only features work pre-prompt.
- **Repo placement:** `packages/core/src/discovery/apple-gating.ts` (`new`, documents the matrix as executable checks).
- **Dependencies:** DISC-026.
- **Acceptance:**
  - [ ] Inbound listening works with privilege undetermined.
  - [ ] Outbound connects before grant wait or retry per DISC-026 rule 4.
- **Test plan:** Unit tests against the matrix table; manual on-device verification of each row.
- **Sources:** `../research/local-discovery-sync-08.md` section 8.2 (summarized; verified retrieval).
- **Baseline:** [ ] New.
- **Arabic and RTL:** No direction-specific behavior.

### DISC-029 Multipeer Connectivity path

- **Parent / sub-features:** DISC-026.
- **What it does:** On Apple platforms the preferred nearby transport is Multipeer Connectivity, which uses Bonjour internally, so every Bonjour rule above applies to it.
- **Rules and edge cases:**
  1. The service type passed to the session initializer must appear in `NSBonjourServices` as the underscored form: type `learninghub-sync` becomes `_learninghub-sync._tcp` (proposal name).
  2. The Multipeer session carries the same pairing proof and encrypted envelope as other transports (DISC-041, LSYN-003); transport choice never changes the security model.
  3. Multipeer behavior beyond the index page is taken from TN3179 in the research; API-level state machine detail (browse, resolve, TXT parsing through Network framework) is `unverified` and marked so in code comments until read.
  4. A Multipeer session drop falls back per the transport order in LSYN-042; the failure surfaces through the DISC-036 taxonomy, never as a silent hang.
  5. A Multipeer browser that finds peers but fails every session attempt (proposal 3 in a row) shows the local-network permission banner per PLAT-151 before more retries.
- **Data:** `sync_sessions.transport = multipeer`.
- **API and events:** Same session events as other transports.
- **UI:** Transport badge Nearby (Apple) on peer rows.
- **Repo placement:** `apps/native` iOS target (`new`), bridge `apps/web/src/platform/multipeer.ts` (`new`).
- **Dependencies:** DISC-026, DISC-027, LSYN-003.
- **Acceptance:**
  - [ ] The declared service type string matches the initializer argument byte for byte.
  - [ ] Sessions carry the encrypted envelope with no plaintext fallback.
- **Test plan:** Two-device manual run on iOS; plist lint.
- **Sources:** `../research/local-discovery-sync-08.md` section 8.3 (summarized; verified retrieval).
- **Baseline:** [ ] New.
- **Arabic and RTL:** No direction-specific behavior at the protocol layer; app UI mirrors in RTL.

### DISC-030 Apple platform edge cases for discovery

- **Parent / sub-features:** DISC-026.
- **What it does:** A set of documented Apple edge cases is handled explicitly so support can diagnose them without guessing.
- **Rules and edge cases:**
  1. App Clips cannot perform local network operations; no app-clip surface advertises discovery.
  2. The simulator does not support local network privacy; discovery tests run on physical devices and the test plan says so.
  3. Shared iPad: all users share one privilege state; the app never implies per-user privacy there.
  4. An alert can trigger even with Wi-Fi off, for example a Bonjour operation with peer-to-peer Wi-Fi enabled; the UI explains this when it happens.
  5. App extensions share the container app's privilege state; extension types that run in the background are denied while undetermined, so extensions never initiate discovery.
  6. On macOS, privilege state is per user account; launchd daemons, root processes and Terminal or SSH command-line tools are allowed automatically, while launchd agents are not; the CLI (PLAT-104) documents this difference.
  7. On macOS the spawning app is treated as responsible for helper processes, so the alert names the app; helpers never prompt separately.
  8. Documented macOS quirks (short-lived processes may never see the alert; multiple installed versions can confuse System Settings) are linked in the support doc (`new`).
- **Data:** None.
- **API and events:** None new.
- **UI:** Support article link from the Denied state.
- **Repo placement:** `docs/support/local-network-apple.md` (`new`).
- **Dependencies:** DISC-026, DISC-027.
- **Acceptance:**
  - [ ] The support doc lists every case above with its source.
  - [ ] Extensions and background paths contain no discovery start call (lint rule).
- **Test plan:** Code-search lint; manual on-device checks for the foreground cases.
- **Sources:** `../research/local-discovery-sync-08.md` section 8.4 (summarized; verified retrieval).
- **Baseline:** [ ] New.
- **Arabic and RTL:** Support doc ships in English and Arabic.
