# 25. Platform-specific: Windows deep dive

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per Windows behavior that differs by version, runtime or packaging. Base Windows rules are file 03 of this folder; these go deeper.

### PLAT-430 Windows 10 versus 11 behavior deltas

- **Parent / sub-features:** PLAT-040.
- **What it does:** Behaviors that differ between the supported Windows versions.
- **Rules and edge cases:**
  1. Supported floor is PLAT-192 (proposal Windows 10 22H2); every feature must work on both 10 and 11, with no 11-only UI assumptions (new rule).
  2. Notification center layout, sounds and focus-assist rules differ per version; the app never depends on notification styling, only on delivery (new rule).
  3. Rounded corners, Mica and other 11-specific visuals are progressive enhancements; 10 renders the plain chrome without defects (new rule).
  4. Failure case: a feature that silently needs a newer Windows build is caught by the version check at startup with a named notice, never a runtime crash (aligns with PLAT-192).
- **Data:** Detected OS build at runtime.
- **API and events:** None.
- **UI:** Version notice where needed.
- **Repo placement:** `apps/native/src-tauri` (existing).
- **Dependencies:** PLAT-192.
- **Test plan:** Matrix: Windows 10 22H2 and the oldest supported Windows 11 build; check notification delivery, visuals, updater.
- **Acceptance:**
  - [ ] All matrix checks pass on both versions.
- **Sources:** Windows version conventions; per-build deltas unverified until tested.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Both versions render RTL correctly.

### PLAT-431 WebView2 runtime channels

- **Parent / sub-features:** PLAT-192, PLAT-129.
- **What it does:** Which WebView2 runtime the app binds and how runtime problems are handled.
- **Rules and edge cases:**
  1. The app binds the evergreen stable runtime; fixed-version packaging is out of scope for v1 (proposal; confirm the webview stack, unverified).
  2. Missing runtime at startup: guided install with the official installer link, one retry, then a named failure state (aligns with PLAT-192 rule 1).
  3. A runtime older than the app requires prompts an update through the evergreen updater; the app never bundles a private downgrade path (new rule).
  4. Failure case: runtime present but corrupted (render process crashes on launch) follows PLAT-302 crash rules plus the WebView2 repair hint in the error page (new rule).
- **Data:** Runtime version detected at runtime.
- **API and events:** None.
- **UI:** Guided install and repair states.
- **Repo placement:** `apps/native/src-tauri` (existing, extend).
- **Dependencies:** PLAT-129, PLAT-192, PLAT-302.
- **Test plan:** Clean machine (no runtime), old runtime, corrupted runtime walkthroughs.
- **Acceptance:**
  - [ ] Missing runtime resolves through the guided path.
- **Sources:** WebView2 distribution conventions; stack choice unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Install guidance localized.

### PLAT-432 Windows power states and Modern Standby

- **Parent / sub-features:** PLAT-042, LSYN-065.
- **What it does:** How sleep, hibernate and Modern Standby affect sync and discovery.
- **Rules and edge cases:**
  1. Sleep and hibernate suspend all discovery and sessions; wake triggers responder re-registration per DISC-004 within proposal 5 seconds (new rule).
  2. Modern Standby (S0 low-power idle) keeps the app technically resident but network-restricted; the app treats it as asleep for discovery purposes (new rule).
  3. Wake timers are never requested to keep discovery alive; discovery yields to sleep (aligns with LSYN-065) (new rule).
  4. Failure case: a session interrupted by sleep resumes per LSYN-011; if the peer also slept, the session restarts from cursors, never from zero (aligns with LSYN-004).
- **Data:** Power-state subscription.
- **API and events:** Sleep and wake events to diagnostics.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` (existing, extend).
- **Dependencies:** DISC-004, LSYN-004, LSYN-011, LSYN-065.
- **Test plan:** Sleep and Modern Standby walkthroughs on hardware that supports both.
- **Acceptance:**
  - [ ] No wake locks for discovery exist.
  - [ ] Post-wake re-registration happens within the budget.
- **Sources:** Windows power model conventions; timings are proposals.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-433 Windows packaging: MSIX versus classic installer

- **Parent / sub-features:** PLAT-232, PLAT-340.
- **What it does:** The packaging format decision and its consequences.
- **Rules and edge cases:**
  1. v1 ships the Tauri default installer (NSIS or MSI per the bundler config in `tauri.conf.json`, verified anchor); MSIX is a later candidate (proposal).
  2. MSIX adoption later must preserve: per-user install, the updater channel (PLAT-120), and clean uninstall (PLAT-342); a packaging change is a release-gated event (new rule).
  3. Per-machine installs are out of scope; all installs are per user (aligns with PLAT-203 rule 2).
  4. Failure case: an interrupted install leaves no half-registered state; the installer rollback is verified per release (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Installer.
- **Repo placement:** `apps/native/src-tauri/tauri.conf.json` (existing).
- **Dependencies:** PLAT-120, PLAT-203, PLAT-342.
- **Test plan:** Install, interrupted install, uninstall audits per format.
- **Acceptance:**
  - [ ] Interrupted installs roll back cleanly.
- **Sources:** Repo anchor `tauri.conf.json`; MSIX behavior unverified until adopted.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Installer localized where the framework supports it.
