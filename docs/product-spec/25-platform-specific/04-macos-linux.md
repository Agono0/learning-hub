# 25. Platform-specific: macOS and Linux

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Honest state: the bundle today targets only NSIS for Windows (`targets: ["nsis"]` in `tauri.conf.json`); macOS and Linux share the desktop capability (`desktop.json` covers windows, macOS, linux) and the web-layer features, but have no configured packaging and no Max Focus enforcement (the focus modules compile only on Windows). These entries spec what exists, what is shared, and the gaps as gaps.

### PLAT-060 macOS packaging and signing

- **Parent / sub-features:** PLAT-000. Children: PLAT-061 to PLAT-067.
- **What it does:** macOS ships as a signed .app bundle (and .dmg) once packaging is configured.
- **Rules and edge cases:**
  1. Today only `nsis` is in `bundle.targets` (existing); adding `app` and `dmg` is a `new` configuration change, tracked here.
  2. Icon assets already include `icon.icns` (existing `tauri.conf.json` icon list).
  3. Signing and notarization need an Apple Developer account; per LANES.md rule 8 no paid dependency may be required, so unsigned distribution with documented Gatekeeper instructions is the default path, and a signed path is an open decision (`unknown`).
  4. The bundle identifier is `dev.learninghub.app` (existing) and stays stable across channels.
  5. Updates use the same updater plugin as Windows once the target exists (PLAT-041), with the same signature requirements.
- **Data:** None.
- **API and events:** None.
- **UI:** None direct.
- **Repo placement:** `apps/native/src-tauri/tauri.conf.json` (existing, extend `new`).
- **Dependencies:** PLAT-041.
- **Acceptance:**
  - [ ] A macOS build produces an installable bundle.
  - [ ] Gatekeeper instructions exist in docs for the unsigned path.
- **Test plan:** Clean Mac install run; Gatekeeper walkthrough.
- **Sources:** `apps/native/src-tauri/tauri.conf.json` (existing code).
- **Baseline:** [ ] Packaging not configured; icons and identifier exist.
- **Arabic and RTL:** No direction-specific behavior.

### PLAT-061 macOS menu bar, window behaviors and shortcuts

- **Parent / sub-features:** PLAT-060.
- **What it does:** macOS gets a native menu bar with the standard app menu, window menu and edit menu, Cmd-key shortcuts, and traffic-light window controls behavior consistent with the platform.
- **Rules and edge cases:**
  1. The app menu holds About, Settings (Cmd+comma), and Quit (Cmd+Q) (new, standard layout).
  2. The edit menu maps to the web layer's undo, redo, cut, copy, paste and select all (new).
  3. Cmd-based table mirrors the Windows Ctrl table (PLAT-049) from one shared definition (new).
  4. Close button hides the window but keeps the app running when a session or sync is active; Quit always quits (new rule).
  5. Fullscreen uses the native macOS fullscreen, not a custom emulation (new rule).
- **Data:** None.
- **API and events:** Menu events route into the web layer (`new` wiring).
- **UI:** Native menus.
- **Repo placement:** `apps/native/src-tauri/src/lib.rs` (`new` menu setup), shortcuts shared with `apps/web/src/lib/shortcuts.ts` (`new`).
- **Dependencies:** PLAT-049, PLAT-060.
- **Acceptance:**
  - [ ] Cmd+Q quits even mid-session after the early-exit gate.
  - [ ] The shortcut table matches the Windows table action for action.
- **Test plan:** Menu walkthrough; shortcut parity test.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Menu items localized; macOS renders RTL menus per system locale.

### PLAT-062 macOS local network privacy for discovery

- **Parent / sub-features:** PLAT-060. Related: DISC-026 to DISC-030.
- **What it does:** macOS 15+ applies the same local network privacy model as iOS, with macOS-specific process rules the support docs must state.
- **Rules and edge cases:**
  1. Privilege state is per user account (research, summarized).
  2. Daemons started by launchd, root processes and command-line tools from Terminal or SSH are allowed automatically; launchd agents are not (research, summarized). The CLI (PLAT-104) documents this.
  3. The app that spawns a helper is responsible, so the alert names the app and the choice covers helpers (research, summarized).
  4. Documented quirks (short-lived processes may get no alert; multiple installed versions can confuse System Settings) go in the support doc (DISC-030 rule 8).
  5. The `.networking.multicast` entitlement is not required on macOS (research), unlike iOS (DISC-027).
- **Data:** None.
- **API and events:** None.
- **UI:** Denied state with System Settings deep link.
- **Repo placement:** `docs/support/local-network-apple.md` (`new`, shared with DISC-030).
- **Dependencies:** DISC-026, DISC-030, PLAT-104.
- **Acceptance:**
  - [ ] The support doc covers every case above.
  - [ ] The Denied state deep link works on macOS 15+.
- **Test plan:** Manual on-device run.
- **Sources:** `../research/local-discovery-sync-08.md` section 8.4 (summarized; verified retrieval).
- **Baseline:** [ ] New.
- **Arabic and RTL:** Support doc ships in English and Arabic.

### PLAT-063 Linux packaging gap and plan

- **Parent / sub-features:** PLAT-060.
- **What it does:** Linux gets community-friendly packaging once configured; today there is none.
- **Rules and edge cases:**
  1. No Linux bundle target is configured (existing `targets: ["nsis"]`); adding AppImage and deb is `new` and tracked here.
  2. WebKitGTK is a system dependency on Linux; the install docs (`new`) name the package per major distro family.
  3. The updater plugin story on Linux is limited by platform support; the honest statement (update in place where supported, otherwise download page) goes in docs (`unknown`: verify against the plugin's Linux support at implementation time).
  4. Idle detection reports unavailable on Linux (existing `idle.rs`), and the UI hides the gate (PLAT-043).
- **Data:** None.
- **API and events:** None.
- **UI:** None direct.
- **Repo placement:** `apps/native/src-tauri/tauri.conf.json` (existing, extend `new`), `docs/install-linux.md` (`new`).
- **Dependencies:** PLAT-041, PLAT-043.
- **Acceptance:**
  - [ ] An AppImage or deb installs and runs on at least one mainstream distro.
  - [ ] Docs name the WebKitGTK dependency.
- **Test plan:** Distro install matrix.
- **Sources:** `apps/native/src-tauri/tauri.conf.json`, `idle.rs` (existing code).
- **Baseline:** [ ] Not configured.
- **Arabic and RTL:** Install docs in English and Arabic.

### PLAT-064 Max Focus on macOS and Linux: honest non-enforcement

- **Parent / sub-features:** PLAT-060.
- **What it does:** Max Focus on macOS and Linux runs on the web-layer gates only. There is no lock window, watchdog or policy hardening, and the UI says so.
- **Rules and edge cases:**
  1. `lock_win.rs` and `lock_watchdog.rs` compile only on Windows (existing `focus.rs` comment); other platforms receive status-only session commands.
  2. The session start screen on macOS and Linux shows the same honest capability note as iOS (PLAT-023).
  3. Building equivalent enforcement for macOS (for example through an accessibility-API watcher) is a future lane entry, marked `unknown` until researched with cleared sources.
  4. The browser extension layer (PLAT-100) still works on macOS and Linux through the loopback server, so in-browser enforcement is available (existing architecture in `focus.rs`, which is not Windows-gated for the loopback part; verify per module).
- **Data:** None.
- **API and events:** Status-only session commands (existing pattern).
- **UI:** Capability note at session start.
- **Repo placement:** `apps/native/src-tauri/src/focus.rs` (existing).
- **Dependencies:** PLAT-045, PLAT-100.
- **Acceptance:**
  - [ ] Session start on macOS shows the honest note.
  - [ ] The extension layer still enforces in-browser rules.
- **Test plan:** Manual session run on macOS.
- **Sources:** `apps/native/src-tauri/src/focus.rs` (existing code).
- **Baseline:** [x] Web-layer gates; [ ] native enforcement (by design, disclosed).
- **Arabic and RTL:** Capability note localized.

### PLAT-065 Desktop notifications on macOS and Linux

- **Parent / sub-features:** PLAT-060.
- **What it does:** Desktop reminders use the Tauri notification plugin under the shared `notification:default` capability, with platform-appropriate permission handling.
- **Rules and edge cases:**
  1. The `default` capability grants `notification:default` to all platforms (existing `default.json`).
  2. The permission catalog ships `notifications` for desktop (existing); macOS permission prompts are system-driven and one-shot, with the settings deep link as the recovery path.
  3. Linux notification behavior depends on the desktop environment's notification daemon; absence of a daemon degrades reminders to in-app badges with a logged note (new rule).
  4. Quiet hours and reminder content rules are shared across platforms (area 13), never re-decided per OS.
- **Data:** As PLAT-003.
- **API and events:** As PLAT-003.
- **UI:** Permission Center with the desktop guidance.
- **Repo placement:** `apps/native/src-tauri/capabilities/default.json` (existing), `apps/web/src/platform/permissions.ts` (existing).
- **Dependencies:** PLAT-003.
- **Acceptance:**
  - [ ] macOS denial shows the settings recovery path.
  - [ ] A Linux session without a notification daemon shows in-app badges.
- **Test plan:** Manual matrix on macOS and a minimal Linux session.
- **Sources:** `apps/native/src-tauri/capabilities/default.json`, `packages/core/src/permissions/index.ts` (existing code).
- **Baseline:** [x] Exists for desktop; Linux daemon degradation rule is [ ] documented.
- **Arabic and RTL:** Permission copy localized.

### PLAT-066 System tray on desktop

- **Parent / sub-features:** PLAT-060.
- **What it does:** A tray icon shows session and sync status with quick actions, on the desktop platforms that support trays.
- **Rules and edge cases:**
  1. Tray menu (new): open, start or end focus session, sync now, pause reminders, quit.
  2. Tray status icon changes for an active focus session and for sync errors (new); it never shows counts of private content in the tooltip on shared machines (privacy rule).
  3. Linux tray support varies by desktop environment; where the tray is unavailable the app works fully without it (degradation rule).
  4. Quit from the tray runs the same session-end and cleanup path as the window quit.
- **Data:** None.
- **API and events:** Tray events route into the web layer (`new`).
- **UI:** Tray icon and menu.
- **Repo placement:** `apps/native/src-tauri/src/lib.rs` (`new` tray setup).
- **Dependencies:** PLAT-060.
- **Acceptance:**
  - [ ] Every tray action matches its window equivalent.
  - [ ] A tray-less Linux session loses no feature.
- **Test plan:** Manual matrix per desktop.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Tray menu localized.

### PLAT-067 Desktop power and sleep handling

- **Parent / sub-features:** PLAT-060.
- **What it does:** Suspend, resume and lid-close events are handled so timers, sessions and sync come back correct after a sleep cycle.
- **Rules and edge cases:**
  1. On resume, wall-clock jumps are detected and focus timers reconcile by elapsed real time, not by counted ticks (new rule; the idle gate in `idle.ts` handles classification).
  2. A sync session interrupted by sleep resumes per LSYN-004.
  3. Reminder scheduling recomputes after resume; a reminder that fell due during sleep fires once with a "while you were away" grouping, never a burst (new rule).
  4. mDNS probing re-runs on wake, per the RFC startup rule (DISC-002 rule 7).
- **Data:** None new.
- **API and events:** OS power events bridged to the web layer (`new`).
- **UI:** Grouped missed reminders.
- **Repo placement:** `apps/native` power-event bridge (`new`), reminder path `apps/web/src/platform/reminders.ts` (existing, extend).
- **Dependencies:** PLAT-043, DISC-002, LSYN-004.
- **Acceptance:**
  - [ ] A 2-hour sleep produces one grouped reminder catch-up, not dozens.
  - [ ] Focus session elapsed time is right after sleep.
- **Test plan:** Sleep and resume matrix on each desktop OS.
- **Sources:** Our design; DISC-002 rule from RFC 6762 via `../research/local-discovery-sync-08.md`.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Grouped reminder copy localized.
