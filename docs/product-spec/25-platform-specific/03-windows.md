# 25. Platform-specific: Windows

**Status:** reachable - `packages/core/src/tasks/idle.ts` exists and the import graph reaches it; `packages/core/tests/tasks-idle.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Windows is the most-built desktop target: NSIS installer, the official updater plugin, window-state persistence, idle detection and the full Max Focus enforcement stack (`focus.rs`, `lock_win.rs`, `lock_watchdog.rs`, `loopback_http.rs`). Existing code is cited per entry.

### PLAT-040 Windows installer and WebView2 bootstrapper

- **Parent / sub-features:** PLAT-000. Children: PLAT-041 to PLAT-049.
- **What it does:** Windows installs through an NSIS per-user installer that downloads WebView2 when missing, so no admin rights are needed.
- **Rules and edge cases:**
  1. Bundle target is `nsis` with `installMode: "currentUser"` (existing `tauri.conf.json`); no machine-wide install is offered.
  2. WebView2 installs through `downloadBootstrapper` mode (existing): the installer fetches the runtime when absent.
  3. Installer metadata: productName Learning HUB, category Education, short description set (existing).
  4. Uninstall leaves user data (database, settings) unless the user chooses removal (new rule; current behavior `unknown`, verify in NSIS hooks).
  5. Upgrade installs reuse the per-user path and never prompt for admin.
- **Data:** None.
- **API and events:** None.
- **UI:** Installer is the NSIS default flow with product branding.
- **Repo placement:** `apps/native/src-tauri/tauri.conf.json` (existing).
- **Dependencies:** PLAT-041.
- **Acceptance:**
  - [ ] Install on a standard (non-admin) account succeeds.
  - [ ] A machine without WebView2 bootstraps it during install.
- **Test plan:** Clean-VM install matrix (WebView2 present and absent, admin and standard users).
- **Sources:** `apps/native/src-tauri/tauri.conf.json` (existing code).
- **Baseline:** [x] Exists. Data-removal choice on uninstall is `unknown`.
- **Arabic and RTL:** Installer text follows NSIS localization; app-side copy localized.

### PLAT-041 Windows shell self-updater

- **Parent / sub-features:** PLAT-040. Related: PLAT-120.
- **What it does:** The Windows shell updates itself through the official Tauri updater plugin, with signed releases fetched from the project's release host.
- **Rules and edge cases:**
  1. The updater plugin is configured with a minisign public key and the endpoint `https://github.com/Agono0/learning-hub/releases/download/channel-pointers/latest.json` (existing `tauri.conf.json`).
  2. Windows install mode is `passive` (existing): the installer runs without interactive prompts but visible.
  3. `createUpdaterArtifacts` is on (existing), so every release produces updater artifacts.
  4. Signature verification failure refuses the update; there is no unsigned fallback path (plugin behavior, configuration-level).
  5. Web assets update separately through the OTA slot system (PLAT-121); the two update paths never race (new coordination rule, `unknown` current behavior).
- **Data:** None.
- **API and events:** Updater plugin events drive the update UI (PLAT-126).
- **UI:** Update available notice, progress, restart prompt.
- **Repo placement:** `apps/native/src-tauri/tauri.conf.json` (existing), plugin init in `apps/native/src-tauri/src/lib.rs` (existing).
- **Dependencies:** PLAT-120, PLAT-126.
- **Acceptance:**
  - [ ] A tampered update artifact is refused.
  - [ ] Passive install requires no button mashing.
- **Test plan:** Signed-update e2e against a test release; tamper test.
- **Sources:** `apps/native/src-tauri/tauri.conf.json`, `lib.rs` (existing code).
- **Baseline:** [x] Exists.
- **Arabic and RTL:** Update copy localized.

### PLAT-042 Window state persistence

- **Parent / sub-features:** PLAT-040.
- **What it does:** Window size, position and maximized state restore across launches on desktop.
- **Rules and edge cases:**
  1. The `window-state` plugin is granted for windows, macOS and linux through the `desktop` capability (existing `desktop.json`).
  2. The main window starts at 1280x820 with minimum 360x560, centered on first run (existing `tauri.conf.json`).
  3. A saved position that lands off-screen (monitor removed) resets to centered (plugin behavior; verified expectation to test).
  4. State is per device and never syncs (device-local rule, LSYN-011).
- **Data:** Plugin-managed state file on disk.
- **API and events:** None.
- **UI:** None direct.
- **Repo placement:** `apps/native/src-tauri/capabilities/desktop.json`, `tauri.conf.json` (existing).
- **Dependencies:** PLAT-040.
- **Cross-references:** Overlapping but distinct: PLAT-240 cover the same scenario from their own edge-file angles; this entry is canonical for the general case (recorded in the duplicate-reconciliation pass).
- **Acceptance:**
  - [ ] Resize, move, close, reopen restores geometry.
  - [ ] Disconnecting a monitor never strands the window off-screen.
- **Test plan:** Manual geometry matrix including monitor removal.
- **Sources:** `apps/native/src-tauri/capabilities/desktop.json`, `tauri.conf.json` (existing code).
- **Baseline:** [x] Exists.
- **Arabic and RTL:** No direction-specific behavior.

### PLAT-043 Windows idle detection for the focus gate

- **Parent / sub-features:** PLAT-040.
- **What it does:** The shell reports how long since the last keyboard or mouse input, so the core idle gate can classify dead time in focus tracking.
- **Rules and edge cases:**
  1. Windows reads `GetLastInputInfo` through a self-contained extern binding (existing `idle.rs`); no extra crate feature.
  2. The millisecond counter wraps at about 49.7 days; the wrapping subtraction is correct for the idle window (existing comment).
  3. Non-Windows targets report `available: false` and the webview hides the idle dialog instead of showing wrong data (existing behavior).
  4. A read failure reports `available: false` with `idle_ms: 0` (existing), never a guessed duration.
  5. Idle data feeds the core idle gate (`packages/core/src/tasks/idle.ts`, existing) which asks the user to classify; tracking never silently absorbs dead time (existing comment, adopted as a rule).
- **Data:** `IdleStatus { idle_ms, available }` (existing).
- **API and events:** Tauri command `system_idle_ms` (existing).
- **UI:** Classify dialog offered by the core gate.
- **Repo placement:** `apps/native/src-tauri/src/idle.rs` (existing), `packages/core/src/tasks/idle.ts` (existing).
- **Dependencies:** PLAT-040.
- **Acceptance:**
  - [ ] Known idle periods report within one second of truth on Windows.
  - [ ] macOS and Linux hide the dialog.
- **Test plan:** Unit tests on the wrapping math; manual idle run.
- **Sources:** `apps/native/src-tauri/src/idle.rs` (existing code).
- **Baseline:** [x] Windows; [ ] elsewhere (by design, hidden).
- **Arabic and RTL:** Classify dialog localized.

### PLAT-044 Max Focus Windows: lock windows across all monitors

- **Parent / sub-features:** PLAT-040.
- **What it does:** During a Max Focus session, borderless always-on-top fullscreen windows cover every monitor, showing the session gate content rather than a bare blackout.
- **Rules and edge cases:**
  1. One lock window per available monitor, created with Tauri window APIs, no raw Win32 (existing `lock_win.rs`).
  2. Lock windows carry the label prefix `max-focus-lock` (existing constant) and load the bundled app shell; the early-exit gate (PIN plus reason) and disclosure screens render inside them (existing comments, M2-17 and M2-18).
  3. `apply_lock_windows` and `release_lock_windows` are idempotent; a crashed session is cleaned up by the next apply or release (existing comment, M2-24 resume path).
  4. A newly connected monitor mid-session gets a lock window (coverage rule; behavior `unknown`, verify in code).
  5. Release always runs at session end, including on error paths.
- **Data:** None.
- **API and events:** Session commands in `focus.rs` (existing).
- **UI:** Lock window content: session status, gate, disclosures.
- **Repo placement:** `apps/native/src-tauri/src/lock_win.rs` (existing).
- **Dependencies:** PLAT-045, PLAT-046.
- **Acceptance:**
  - [ ] Every monitor is covered for the whole session.
  - [ ] A crash followed by relaunch converges to exactly one lock window per monitor.
- **Test plan:** Multi-monitor manual matrix; crash-resume run.
- **Sources:** `apps/native/src-tauri/src/lock_win.rs` (existing code).
- **Baseline:** [x] Exists; hot-plug monitor case `unknown`.
- **Arabic and RTL:** Lock window content mirrors in RTL.

### PLAT-045 Max Focus Windows: foreground watchdog

- **Parent / sub-features:** PLAT-044.
- **What it does:** A watchdog minimizes desktop applications that are not permitted during a Max Focus session, paired with the browser extension for in-browser enforcement.
- **Rules and edge cases:**
  1. Two enforcement layers (existing `focus.rs` header): the loopback-paired Chrome MV3 extension (PLAT-047) and the foreground window watchdog.
  2. The watchdog cadence and heartbeat windows are defined in `focus.rs` (existing); cadence values are design constants, not user settings.
  3. The session commands are compiled only on Windows; other platforms get status-only fallbacks (existing `focus.rs` comment).
  4. The allowlist comes from the session configuration, consistent with the Android tiers (PLAT-005).
  5. Emergency exit and session end always stop the watchdog.
- **Data:** Session allowlist (existing focus feature).
- **API and events:** Session commands in `focus.rs` (existing).
- **UI:** Session banner when the watchdog acts.
- **Repo placement:** `apps/native/src-tauri/src/focus.rs` (existing).
- **Dependencies:** PLAT-044, PLAT-047.
- **Acceptance:**
  - [ ] An unpermitted foreground app is minimized within one cadence interval.
  - [ ] Session end restores normal window behavior.
- **Test plan:** Manual enforcement matrix; timing test on the cadence.
- **Sources:** `apps/native/src-tauri/src/focus.rs` (existing code).
- **Baseline:** [x] Exists.
- **Arabic and RTL:** Banner copy localized.

### PLAT-046 Max Focus Windows: Task Manager policy hardening with restore guarantee

- **Parent / sub-features:** PLAT-044.
- **What it does:** With explicit per-session opt-in (elevated), the session sets the per-user `DisableTaskMgr` policy and re-asserts it on a watchdog interval, and always restores it afterwards.
- **Rules and edge cases:**
  1. The policy value `HKCU\Software\Microsoft\Windows\CurrentVersion\Policies\System\DisableTaskMgr` is set to 1 for the session (existing `lock_watchdog.rs`, M2-08).
  2. A watchdog thread re-asserts the value every `WATCHDOG_INTERVAL_MS` for the session's life (existing).
  3. The restore guarantee is structural: the `TaskMgrGuard` writes the value back to 0 in its `Drop`, so panics, early returns and normal release all restore it (existing comment); only `std::process::abort` skips it, and the next session re-asserts anyway.
  4. Writes go to HKCU (per-user), not HKLM (existing).
  5. Opt-in is per session and elevated; the session never enables hardening silently (existing comment: optional elevation per session).
  6. The watchdog is a thread in this process, not a separate executable (existing decision record reference `docs/handoffs/M2-08.md`).
- **Data:** None.
- **API and events:** None.
- **UI:** Opt-in checkbox at session start with an honest description.
- **Repo placement:** `apps/native/src-tauri/src/lock_watchdog.rs` (existing).
- **Dependencies:** PLAT-044.
- **Acceptance:**
  - [ ] Task Manager cannot open during a hardened session.
  - [ ] After every exit path, including a kill, the policy reads 0 at next check.
- **Test plan:** Kill and crash tests verifying restore; policy audit before and after.
- **Sources:** `apps/native/src-tauri/src/lock_watchdog.rs` (existing code).
- **Baseline:** [x] Exists.
- **Arabic and RTL:** Opt-in copy localized with careful wording review.

### PLAT-047 Loopback pairing server for the browser extension

- **Parent / sub-features:** PLAT-045.
- **What it does:** A local HTTP server on 127.0.0.1:47615 pairs the desktop shell with the Chrome extension so focus enforcement covers the browser, hardened against local abuse.
- **Rules and edge cases:**
  1. The server listens on loopback only, port 47615 (existing constant in `focus.rs`).
  2. Token comparison is constant-time (`ct_eq` in `loopback_http.rs`, existing): no early return on mismatch or length difference.
  3. Request heads are bounded: 8 KB cap (`MAX_HEAD_BYTES`), 5-second total read deadline, 5-second write timeout (existing `loopback_http.rs`).
  4. At most 16 concurrent connections (`MAX_CONNECTIONS`, existing); extra connections get a 503 and close.
  5. The hardening covers local resource and timing abuse only; it does not authenticate who owns the port (existing comment, adopted as an honest limit).
  6. The pairing token is per device and never synced or exported (device-local rule, LSYN-011).
- **Data:** Pairing token storage (`unknown`: confirm location).
- **API and events:** Routes classified by `classify` in `loopback_http.rs` (existing).
- **UI:** Extension pairing flow in settings.
- **Repo placement:** `apps/native/src-tauri/src/focus.rs`, `loopback_http.rs` (existing), extension `apps/extension` (existing).
- **Dependencies:** PLAT-045, PLAT-100.
- **Acceptance:**
  - [ ] A flood of idle connections gets 503s while real clients still work.
  - [ ] A wrong token never short-circuits the comparison (timing test).
- **Test plan:** Load test on the connection cap; timing analysis on `ct_eq`; unit tests on the bounded reader.
- **Sources:** `apps/native/src-tauri/src/loopback_http.rs`, `focus.rs` (existing code).
- **Baseline:** [x] Exists.
- **Arabic and RTL:** No direction-specific behavior.

### PLAT-048 Single instance and deep links on Windows

- **Parent / sub-features:** PLAT-040.
- **What it does:** Only one app instance runs at a time; a second launch focuses the existing window, and deep links route into the running instance.
- **Rules and edge cases:**
  1. The single-instance plugin is registered (existing `lib.rs`); a second launch passes its arguments to the first instance.
  2. Deep link scheme (proposal: `learninghub://`) opens the app to a parsed route; unknown routes land on the home screen with no error (new rule).
  3. Deep links that arrive during a Max Focus session queue behind the session gate (consistency with PLAT-008).
  4. Link payloads are parsed defensively: no query value is ever executed, written to disk or synced without validation (new rule).
- **Data:** None.
- **API and events:** Second-instance callback in `lib.rs` (existing).
- **UI:** None direct.
- **Repo placement:** `apps/native/src-tauri/src/lib.rs` (existing plugin), deep link registration (`new` in `tauri.conf.json`).
- **Dependencies:** PLAT-040.
- **Acceptance:**
  - [ ] A second launch focuses the first window.
  - [ ] A malformed deep link never crashes or navigates wrongly.
- **Test plan:** Launch matrix; deep link fuzz inputs.
- **Sources:** `apps/native/src-tauri/src/lib.rs` (existing code).
- **Baseline:** [~] Single instance exists; deep links are [ ].
- **Arabic and RTL:** No direction-specific behavior.

### PLAT-049 Windows keyboard shortcuts and system integration

- **Parent / sub-features:** PLAT-040.
- **What it does:** A documented shortcut table covers global and in-app keys on Windows, consistent with the web and macOS tables, with Windows-specific keys where the platforms differ.
- **Rules and edge cases:**
  1. In-app shortcuts follow one shared table (area 13 settings shows it); Windows uses Ctrl where macOS uses Cmd.
  2. A global quick-capture hotkey (new, proposal default Ctrl+Shift+L) opens the capture box from anywhere; it is user-remappable and can be disabled.
  3. Global hotkeys never work during another app's fullscreen exclusive mode (games), to avoid stealing focus (new rule).
  4. Shortcut conflicts with the OS are detected at registration and reported, never silently dropped (new rule).
- **Data:** Shortcut bindings in user settings (`new` keys, `unknown`: confirm settings shape).
- **API and events:** None.
- **UI:** Shortcut editor in settings with conflict display.
- **Repo placement:** `apps/web/src/lib/shortcuts.ts` (`new`), global hotkey via Tauri plugin (`new` capability).
- **Dependencies:** PLAT-040.
- **Acceptance:**
  - [ ] The global hotkey works from another app and is remappable.
  - [ ] A conflicting registration shows an error in settings.
- **Test plan:** Manual hotkey matrix; conflict test.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Shortcut editor copy localized; key names stay English.
