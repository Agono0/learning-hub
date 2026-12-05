# 26. Local sync: Android NSD bridge

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/local-discovery-sync-08.md` section 5 (Android NSD page, CC-BY licensed, retrieved 2026-11-29; behavior summarized, not copied). These entries describe the Android bridge for the discovery model in `01-discovery-mdns-dnssd.md`. The Android shell is the Tauri app (`apps/native`, minSdkVersion 26 per `apps/native/src-tauri/tauri.conf.json`).

### DISC-011 Android NSD registration states

- **Parent / sub-features:** DISC-001, DISC-002.
- **What it does:** On Android, advertising registers the sync service with `NsdManager` and tracks the asynchronous registration callbacks, mapping them onto the probing and announced states.
- **Rules and edge cases:**
  1. Registration is asynchronous: work that depends on the advertised name runs only after `onServiceRegistered`.
  2. The name in `onServiceRegistered` is the name Android actually used, which may differ from the requested one; the app saves the granted name, never the requested one.
  3. Android resolves conflicts by renaming (for example `LearningHub` to `LearningHub (1)`); the granted name feeds DISC-003 persistence.
  4. `onRegistrationFailed(info, errorCode)` branches on the error code and surfaces the DISC-010 Error state, never a silent retry loop.
  5. `onServiceUnregistered` fires only after the app itself calls `unregisterService`; its arrival confirms a clean local shutdown.
  6. `onUnregistrationFailed` is logged and retried once; a service left registered after close would accept connections to a dead listener.
- **Data:** Registration state per service: `registering`, `registered(name)`, `failed(code)`, `unregistered` (`new`, in memory).
- **API and events:** Bridge `NsdBridge.register(serviceInfo)` (`new`); maps to the discovery event stream.
- **UI:** Error state text names the failure class (already active, max limit, internal) where the code allows.
- **Repo placement:** `apps/native` Kotlin plugin (`new`, mirrors the `max-focus-android` and `MaxUpdatePlugin` pattern in `apps/native/src-tauri/src/lib.rs`), webview bridge `apps/web/src/platform/nsd.ts` (`new`).
- **Dependencies:** DISC-001, DISC-003, DISC-007.
- **Acceptance:**
  - [ ] The granted name from `onServiceRegistered` is what the app stores and shows.
  - [ ] A forced duplicate registration produces the rename path and persists the granted name.
  - [ ] Closing the app unregisters the service.
- **Test plan:** Emulator test with two app instances; unit tests on the bridge state mapping.
- **Sources:** `../research/local-discovery-sync-08.md` section 5.1 (Android NSD page, verified).
- **Baseline:** [ ] New. The Tauri Android shell exists (`apps/native`, minSdk 26) but has no NSD plugin.
- **Arabic and RTL:** Whether Android normalizes or reorders Arabic service names is not stated in the source, marked `unverified`; the app displays the granted string verbatim.

### DISC-012 Android NSD discovery lifecycle

- **Parent / sub-features:** DISC-001.
- **What it does:** Scanning on Android runs through `discoverServices` with a listener whose callback stream is the only source of state, and it follows the activity lifecycle so an idle app is not burning radio time.
- **Rules and edge cases:**
  1. Discovery starts with `discoverServices(SERVICE_TYPE, PROTOCOL_DNS_SD, listener)` and returns immediately; callbacks carry every later state.
  2. `onServiceFound` carries name and type only, not an address; resolve is a separate step (DISC-013).
  3. The app's own advertisement comes back through `onServiceFound`; the app filters it out by comparing the granted instance name.
  4. `onServiceLost` moves the peer row to `lost` and starts the cache-expiry path (DISC-005).
  5. Discovery is documented as expensive: it stops when the parent activity pauses and restarts on resume; no `found` events may arrive after stop (adopts research acceptance item 3, unexecuted).
  6. `onStartDiscoveryFailed` and `onStopDiscoveryFailed` both call `stopServiceDiscovery` to reset the listener before any retry.
- **Data:** None new; feeds `discovered_peers`.
- **API and events:** `NsdBridge.startDiscovery()` / `.stopDiscovery()` (`new`).
- **UI:** Nearby sheet Scanning state binds to this lifecycle; backgrounding the app shows scanning paused.
- **Repo placement:** Same bridge files as DISC-011 (`new`).
- **Dependencies:** DISC-001, DISC-005, DISC-010.
- **Acceptance:**
  - [ ] Discovery stops within one second of the activity pausing, with no late events.
  - [ ] The app's own service never appears as a peer row.
  - [ ] A failed start resets the listener and shows the Error state.
- **Test plan:** Lifecycle test on emulator (pause, resume, stop); event-order unit tests.
- **Sources:** `../research/local-discovery-sync-08.md` section 5.2 (verified).
- **Baseline:** [ ] New.
- **Arabic and RTL:** No direction-specific behavior.

### DISC-013 Android resolve as a separate step

- **Parent / sub-features:** DISC-012.
- **What it does:** A found service is not connectable until resolved. Resolve runs per peer, on demand, and can fail independently of discovery.
- **Rules and edge cases:**
  1. `onServiceResolved` carries `host` (InetAddress) and `port`; only then can a socket open.
  2. `onResolveFailed(info, errorCode)` marks the peer row unresolvable with a retry action; it never blocks discovery of other peers.
  3. Resolve runs when the user taps a peer or when an auto-sync rule (LSYN-005) selects it, not for every found service, to limit radio and CPU cost.
  4. A resolved address is re-validated before each connect if `last_seen` is older than the host-record TTL (120 seconds, DISC-005).
  5. Simultaneous resolves are capped (proposal: 3 in flight) to avoid the documented resolve-failure storm on busy networks.
- **Data:** `discovered_peers.host`, `port`, `state = resolved` on success.
- **API and events:** `NsdBridge.resolve(serviceInfo)`; emits `resolved` or `failed(code)`.
- **UI:** Peer row shows a resolving spinner, then the connect affordance.
- **Repo placement:** Same bridge files as DISC-011 (`new`).
- **Dependencies:** DISC-012, DISC-005.
- **Acceptance:**
  - [ ] A found-but-unresolved peer cannot be connected to.
  - [ ] A failed resolve offers retry without losing the peer row.
  - [ ] No more than 3 resolves run at once.
- **Test plan:** Unit tests on the resolve queue; emulator test with a service that vanishes between found and resolve.
- **Sources:** `../research/local-discovery-sync-08.md` sections 5.2 and 10 (verified).
- **Baseline:** [ ] New.
- **Arabic and RTL:** No direction-specific behavior.

### DISC-014 Android NSD permission posture

- **Parent / sub-features:** DISC-011.
- **What it does:** The Android manifest and runtime prompts declare exactly the permissions local discovery needs, separated into install-time and dangerous (runtime) classes.
- **Rules and edge cases:**
  1. The NSD page read does not state a runtime permission requirement for NSD itself; whether Android 13+ requires `NEARBY_WIFI_DEVICES` for mDNS-based NSD is marked `unverified` in the research and stays `unverified` here until the platform doc is read.
  2. `INTERNET` is declared because the sync transport uses standard sockets even with no internet route (matches the Wi-Fi Direct page note).
  3. `ACCESS_WIFI_STATE` and `CHANGE_WIFI_STATE` are declared only in the build flavor that ships Wi-Fi Direct (DISC-020).
  4. Dangerous permissions (nearby devices, location where required) are requested at the moment the user opens the Nearby sheet, never at install or first launch.
  5. Denial lands in the DISC-010 Denied state with an explanation and a settings path; a second denial with do-not-ask-again shows the manual settings route.
  6. Normal versus dangerous permission classes are listed separately in the manifest review doc (`new`), per the research caveat.
- **Data:** Permission states feed `apps/web/src/platform/permissions.ts` snapshot (existing: `detectPermissions`, `PermissionSnapshot`).
- **API and events:** Permission change triggers a discovery restart or teardown.
- **UI:** Rationale sheet before the system prompt; Denied state after.
- **Repo placement:** `apps/native/src-tauri/gen/android` manifest (`new` entries), `apps/web/src/platform/permissions.ts` (existing, extend with nearby-devices ids, `new` ids).
- **Dependencies:** DISC-010, PLAT-041 (permission snapshot).
- **Acceptance:**
  - [ ] The manifest declares no location permission for the NSD-only path unless the `unverified` requirement resolves to needed.
  - [ ] Denial produces the Denied state, not a crash or a spinner.
  - [ ] Granting permission from settings resumes scanning without an app restart.
- **Test plan:** Emulator runs across API 26, 31 and 33+ permission models; manifest lint test.
- **Sources:** `../research/local-discovery-sync-08.md` sections 5.2, 6.1 and 11 (verified page content plus the flagged gap).
- **Baseline:** [~] `apps/web/src/platform/permissions.ts` exists with a snapshot model; nearby-devices ids are [ ].
- **Arabic and RTL:** Rationale text is localized; permission dialogs are system-rendered and follow the OS locale.

### DISC-015 Discovery on battery and radio budgets

- **Parent / sub-features:** DISC-001.
- **What it does:** Scanning and advertising respect battery and radio budgets so an always-on study app does not drain the device.
- **Rules and edge cases:**
  1. Continuous scanning runs only while the Nearby sheet is visible or an active sync session needs it.
  2. Background scanning, when enabled, uses duty cycling (proposal: 15 seconds on, 105 seconds off) instead of continuous discovery.
  3. Advertising while the screen is off is a setting (default off), because a discoverable device answers probes and burns power.
  4. Discovery stops entirely in battery-saver mode unless the user overrides per session.
  5. Every start has a matching stop in the lifecycle; a leaked discovery session is treated as a bug with a telemetry counter (no personal data).
- **Data:** Settings keys `discovery.background_scan`, `discovery.advertise_screen_off`, `discovery.duty_cycle` (`new`, in `user_settings` JSON, `unknown`: confirm shape in `packages/db/src/schema.ts`).
- **API and events:** None new.
- **UI:** Settings toggles under a Local sync group; battery-saver notice on the Nearby sheet.
- **Repo placement:** `packages/core/src/discovery/scheduler.ts` (`new`), settings UI under `apps/web/app/settings` (`unknown`: confirm route).
- **Dependencies:** DISC-012, DISC-014.
- **Acceptance:**
  - [ ] Closing the Nearby sheet stops continuous scanning within one second.
  - [ ] Battery-saver mode stops discovery unless overridden.
  - [ ] Duty cycle timings match the setting within one second over a 10-minute run.
- **Test plan:** Unit tests on the scheduler; manual battery-saver walkthrough.
- **Sources:** `../research/local-discovery-sync-08.md` sections 5.2 and 10 (discovery is expensive, stop on pause; verified). Duty-cycle numbers are our proposals.
- **Baseline:** [ ] New.
- **Arabic and RTL:** No direction-specific behavior.
