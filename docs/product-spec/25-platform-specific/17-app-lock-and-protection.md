# 25. Platform-specific: app lock and screen protection

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per protection surface. Existing anchors: `apps/native/src-tauri/src/lock_win.rs` and `lock_watchdog.rs` (read at baseline; desktop lock window and watchdog exist).

### PLAT-220 Desktop app lock

- **Parent / sub-features:** PLAT-040, PLAT-060.
- **What it does:** Locking the desktop app after idle or on demand.
- **Rules and edge cases:**
  1. The lock window covers the full app and dismisses only on unlock; the watchdog re-raises it if focus is stolen (repo: `lock_win.rs`, `lock_watchdog.rs`, existing behavior to document and test).
  2. Idle timeout default proposal 10 minutes, configurable per device from 1 to 60 minutes; the timer resets on real input, not on background events (new rule).
  3. Manual lock is available from the menu and a shortcut (PLAT-170 set); locking never loses unsaved work (new rule).
  4. Unlock uses the account method configured by the user; a failed attempt counter locks the input for proposal 30 seconds after 5 failures (new rule).
- **Data:** Lock settings per device (`new`).
- **API and events:** Lock and unlock events to the diagnostics log.
- **UI:** Lock window.
- **Repo placement:** `apps/native/src-tauri/src/lock_win.rs`, `lock_watchdog.rs` (existing, extend).
- **Dependencies:** PLAT-170.
- **Acceptance:**
  - [ ] The watchdog re-raises the lock window after focus theft.
  - [ ] Locking never discards unsaved work.
- **Test plan:** Watchdog test; idle-timer tests.
- **Sources:** Repo anchors (existing); timeouts and counters are proposals.
- **Baseline:** [x] Lock window and watchdog exist; [ ] settings and counters new.
- **Arabic and RTL:** Lock screen localized.

### PLAT-221 Mobile biometric lock

- **Parent / sub-features:** PLAT-001, PLAT-020.
- **What it does:** Biometric or device-passcode lock on mobile.
- **Rules and edge cases:**
  1. The lock uses the platform biometric prompt with device-passcode fallback; no custom PIN system in v1 (new rule).
  2. Default off; enabling shows what it protects (app content) and that the OS owns the biometric data (new rule).
  3. Biometric changes on the device (enrollment reset) invalidate the app's unlock approval and require re-authentication through the platform prompt (platform API behavior; treat exact invalidation semantics as unverified per OS).
  4. The lock engages immediately when the app backgrounds, per the mobile privacy rules in file 01 of this folder (new rule).
- **Data:** Lock enabled flag per device (`new`).
- **API and events:** None.
- **UI:** Lock screen.
- **Repo placement:** `apps/android`, `apps/ios` (`unknown`: confirm module paths).
- **Dependencies:** PLAT-001, PLAT-020.
- **Acceptance:**
  - [ ] Passcode fallback works.
  - [ ] Backgrounding engages the lock.
- **Test plan:** Enrollment-reset walkthrough.
- **Sources:** Platform biometric API conventions; invalidation semantics unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Lock screen localized.

### PLAT-222 Screenshot and screen-recording protection

- **Parent / sub-features:** PLAT-001, PLAT-020.
- **What it does:** Protecting sensitive screens from capture.
- **Rules and edge cases:**
  1. Recovery codes and pairing codes render on protected surfaces: Android flags the window secure, iOS obscures the field in the app switcher (platform APIs; exact flags unverified until implemented) (new rule).
  2. Protection applies to the specific sensitive screens only, not the whole app; blocking all screenshots harms support workflows (new rule).
  3. When protection is active the UI says so once per screen visit (new rule).
  4. Screen sharing during a call obscures protected fields; the app cannot control the call app, so sensitive fields mask by default during detected screen sharing (best-effort, unverified per platform).
- **Data:** None.
- **API and events:** None.
- **UI:** Protected screens, notice.
- **Repo placement:** Platform UI layers (`unknown`: confirm).
- **Dependencies:** DISC-040, DISC-011.
- **Acceptance:**
  - [ ] Sensitive screens resist capture per platform capability.
  - [ ] Ordinary screens stay shareable.
- **Test plan:** Capture tests per platform.
- **Sources:** Platform secure-window APIs; details unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notice localized.

### PLAT-223 Rooted and jailbroken devices

- **Parent / sub-features:** PLAT-001, PLAT-020.
- **What it does:** The app's stance on modified devices.
- **Rules and edge cases:**
  1. The app runs on rooted or jailbroken devices; it does not block them (new rule; blocking creates false positives and the threat model does not require it).
  2. A one-time notice warns that device protections are weaker on modified devices, shown once per install (new rule).
  3. Secrets stay in the platform keystore regardless; keystore guarantees on modified devices are weaker and the notice says so plainly (new rule).
  4. Detection is best-effort; a wrong detection never blocks any feature (new rule).
- **Data:** Notice-shown flag per install.
- **API and events:** None.
- **UI:** Notice.
- **Repo placement:** Platform startup checks (`unknown`: confirm location).
- **Dependencies:** PLAT-023.
- **Acceptance:**
  - [ ] Modified devices keep full functionality.
  - [ ] The notice shows once.
- **Test plan:** Detection walkthrough.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notice localized.
