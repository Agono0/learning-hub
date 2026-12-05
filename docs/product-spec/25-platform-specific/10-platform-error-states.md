# 25. Platform-specific: error states per platform

**Status:** reachable - `apps/web/src/platform/pwa.ts` exists and the import graph reaches it; `packages/core/tests/discovery-android-errors.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per platform error family: exact trigger, user-facing message behavior, retry policy and recovery path. Capability rules live in files 01 to 08 of this folder; these entries cover only what happens when something fails.

### PLAT-150 Android discovery error states

- **Parent / sub-features:** PLAT-004, DISC-022.
- **What it does:** Defines behavior for the three Android failure modes: runtime permission denial, missing Google services, and battery-saver throttling.
- **Rules and edge cases:**
  1. BLE permission denied once shows a rationale sheet and re-asks; denied twice shows a sheet with a button that deep-links to the app system settings; the app never asks a third time in the same session.
  2. Missing Google Play services shows a one-time banner that local discovery is unavailable; the rest of sync is unaffected.
  3. Battery-saver throttling (DISC-015) shows a non-blocking notice inside the Nearby sheet, never a dialog.
  4. Every error state has a retry action; none of them locks the user out of manual pairing-code entry.
- **Data:** Denial counts kept in memory per session; nothing persisted.
- **API and events:** None.
- **UI:** Rationale sheet, banner, notice.
- **Repo placement:** `packages/core/src/discovery/android-errors.ts` (`new`).
- **Dependencies:** PLAT-004, DISC-015, DISC-022.
- **Acceptance:**
  - [ ] Two denials deep-link to settings; no third prompt in session.
  - [ ] Manual code entry works in every error state.
- **Test plan:** Permission-denial walkthroughs; GMS-missing emulator run.
- **Sources:** `../research/local-discovery-sync-08.md` sections 3.2 and 10 (verified behavior basis).
- **Baseline:** [ ] New.
- **Arabic and RTL:** Error copy localized and reviewed.

### PLAT-151 iOS discovery error states

- **Parent / sub-features:** PLAT-020.
- **What it does:** Covers local-network permission denial and the iOS 17.4 temporary-permission case.
- **Rules and edge cases:**
  1. A denied local-network permission stops advertising and scanning silently at the OS level; the app detects the failure state and shows a banner with a Settings deep link.
  2. The banner reappears at most once per day while the state persists.
  3. iOS 17.4 temporary toggling (PLAT-020 rule 3) shows a one-time banner that discovery may pause; no settings link exists for it, so the copy must say so.
  4. Foreground-only scanning continues whenever permission and state allow; the app never claims background discovery on iOS.
- **Data:** None persisted.
- **API and events:** None.
- **UI:** Banner with deep link.
- **Repo placement:** `packages/core/src/discovery/apple-errors.ts` (`new`).
- **Dependencies:** PLAT-020, DISC-015.
- **Acceptance:**
  - [ ] Denied state shows the banner with a working deep link.
  - [ ] Banner frequency is capped at once per day.
- **Test plan:** Simulator denial walkthrough.
- **Sources:** `../research/local-discovery-sync-08.md` section 3.1 (verified basis).
- **Baseline:** [ ] New.
- **Arabic and RTL:** Banner localized.

### PLAT-152 Windows sync error states

- **Parent / sub-features:** PLAT-041, DISC-021.
- **What it does:** Covers loopback firewall blocks and update-signing failures on Windows.
- **Rules and edge cases:**
  1. A blocked local sync connection (DISC-021) shows the firewall checklist once per incident, with a re-test button.
  2. An update package failing signature verification is rejected before install and logged; the user sees "update could not be verified" with a retry, never a partially applied update (PLAT-123 rule 5).
  3. TLS certificate installation failure for the loopback server falls back to a random token URL (DISC-021 rule 3) with no error dialog.
  4. The app never asks the user to disable the firewall globally; instructions name the app and port only.
- **Data:** Incident state in memory.
- **API and events:** None.
- **UI:** Checklist card, update error notice.
- **Repo placement:** `apps/native/src-tauri/src/loopback_http.rs` (existing, extend), `update.rs` (existing, extend).
- **Dependencies:** DISC-021, PLAT-123.
- **Acceptance:**
  - [ ] Checklist appears on block and re-test works.
  - [ ] A tampered update package is rejected before install.
- **Test plan:** Firewall walkthrough; tampered-package test.
- **Sources:** `../research/local-discovery-sync-08.md` section 5.2 (verified basis); repo anchors `loopback_http.rs`, `update.rs`.
- **Baseline:** [x] Server and updater exist; [ ] error surfaces are new.
- **Arabic and RTL:** Checklist localized.

### PLAT-153 macOS and Linux error states

- **Parent / sub-features:** PLAT-060.
- **What it does:** Covers macOS local-network permission denial and a missing mDNS responder on Linux.
- **Rules and edge cases:**
  1. macOS denial shows a banner with a Settings deep link, once per day at most; copy names the macOS version path because the pane moved in recent releases.
  2. Linux without a running mDNS responder (Avahi) shows a setup card with per-distro install hints for the top distributions only, plus a manual pairing-code fallback.
  3. Both states degrade to manual pairing; no feature is fully blocked.
  4. The app never installs system daemons itself; it only points.
- **Data:** None persisted.
- **API and events:** None.
- **UI:** Banner, setup card.
- **Repo placement:** `packages/core/src/discovery/desktop-errors.ts` (`new`).
- **Dependencies:** PLAT-060, DISC-022.
- **Acceptance:**
  - [ ] macOS denial shows a working deep link.
  - [ ] Linux fallback card offers manual pairing.
- **Test plan:** Walkthroughs on both platforms.
- **Sources:** `../research/local-discovery-sync-08.md` sections 3.1 and 3.3 (verified basis).
- **Baseline:** [ ] New.
- **Arabic and RTL:** Cards localized.

### PLAT-154 Web and PWA error states

- **Parent / sub-features:** PLAT-080.
- **What it does:** Covers unsupported local discovery in the browser and PWA install failures.
- **Rules and edge cases:**
  1. Any mDNS or BLE attempt from the browser shows the "use the app" banner once per day at most (PLAT-080 rule 4); manual pairing codes remain available.
  2. A failed PWA install leaves the tab app fully working; install is retried only when the prompt event fires again (PLAT-082 rule 4).
  3. A service worker update failure keeps the old worker and retries at the next visit (PLAT-083 rule 4).
  4. None of these states shows a red error screen; they are informational.
- **Data:** Banner dismissal stored per day in local storage.
- **API and events:** None.
- **UI:** Banner, install fallback.
- **Repo placement:** `registerServiceWorker` in `apps/web/src/platform/pwa.ts` (existing; its own comment cites this entry's rules 3 and 4). `install-pwa.ts` and `sw-register.ts` never existed. Not built: rules 1 and 2, the daily banner and the install retry.
- **Dependencies:** PLAT-080, PLAT-082, PLAT-083.
- **Acceptance:**
  - [ ] Browser discovery attempt shows the banner at most daily.
  - [ ] Worker update failure keeps the app working.
- **Test plan:** Browser walkthroughs.
- **Sources:** `../research/local-discovery-sync-08.md` section 3.3 (verified basis).
- **Baseline:** [x] Platform files exist; [ ] error states new.
- **Arabic and RTL:** Banner localized.

### PLAT-155 Extension, CLI and MCP error states

- **Parent / sub-features:** PLAT-100, PLAT-104, PLAT-106.
- **What it does:** Covers host handshake, CLI parse, and MCP tool-call failures.
- **Rules and edge cases:**
  1. Host handshake failure shows an extension error page with the failing stage, version strings and a retry (PLAT-101 rule 3).
  2. CLI parse failures exit non-zero with `error:` on stderr and never print partial results (PLAT-105 rules 2 and 4).
  3. MCP tool failures return structured errors and never throw through the protocol (PLAT-106 rule 3).
  4. All three surfaces keep errors machine-readable first and human-readable second (JSON or `error:` lines), because callers are scripts and agents.
- **Data:** None.
- **API and events:** CLI non-zero exit; MCP error payloads.
- **UI:** Extension error page.
- **Repo placement:** `apps/extension/src/host-handshake.ts` (`new`), `apps/cli/src/commands/` (existing, extend), `apps/mcp/src/tools/` (existing, extend).
- **Dependencies:** PLAT-101, PLAT-105, PLAT-106.
- **Acceptance:**
  - [ ] Handshake failure names the failing stage.
  - [ ] CLI failures exit non-zero with clean stderr.
- **Test plan:** Failure injection tests on all three surfaces.
- **Sources:** Repo anchors listed; behavior rules are ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Machine-readable errors stay English.

### PLAT-156 Updater error states

- **Parent / sub-features:** PLAT-120, PLAT-123.
- **What it does:** Covers update check, download, verification and install failures on all desktop platforms.
- **Rules and edge cases:**
  1. A failed update check retries per backoff and never nags; a failed download resumes or restarts cleanly (PLAT-121 rules 2 and 3).
  2. Signature verification failure rejects the package and logs it; the user sees a verification error with retry, and the running version is untouched (PLAT-123 rule 5).
  3. No automatic downgrade ever installs: a lower-versioned package is rejected (PLAT-123 rule 4).
  4. Enterprise pause (PLAT-122) shows the paused state in the updater UI with the managing policy named, not a silent absence.
- **Data:** Update state in the store per `update.rs`.
- **API and events:** Updater events from the native layer.
- **UI:** Updater status area.
- **Repo placement:** `apps/native/src-tauri/src/update.rs` (existing, extend).
- **Dependencies:** PLAT-120, PLAT-121, PLAT-122, PLAT-123.
- **Acceptance:**
  - [ ] Tampered package rejected, running version untouched.
  - [ ] Paused state visible with the policy named.
- **Test plan:** Tampered package test; downgrade attempt test.
- **Sources:** Repo anchors `update.rs`, `tauri.conf.json` (existing); rules are ours.
- **Baseline:** [x] Updater wired; [ ] error surfaces new.
- **Arabic and RTL:** Status copy localized.
