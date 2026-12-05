# 25. Platform-specific: version support and deprecation

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per platform for minimum versions and end-of-support behavior. Specific version numbers are proposals until the support policy is ratified.

### PLAT-190 Android version support

- **Parent / sub-features:** PLAT-001.
- **What it does:** Minimum Android version and end-of-support behavior.
- **Rules and edge cases:**
  1. Minimum version proposal: Android 10 (API 29); below it the app does not install (proposal).
  2. Features degrade by capability, not by version checks alone: BLE discovery requires the runtime capability, not a version number (PLAT-004).
  3. Devices one major version behind the minimum get a warning that support ends soon, with the date named; devices below the minimum get a final-version notice (new rule).
  4. End-of-support never blocks access to existing data: read and export always work (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Warning and final-version notices.
- **Repo placement:** `apps/android` manifest and checks (`unknown`: confirm module path).
- **Dependencies:** PLAT-004.
- **Acceptance:**
  - [ ] Below-minimum devices keep read and export.
  - [ ] The warning names the end date.
- **Test plan:** Version walkthroughs.
- **Sources:** Version floor is our proposal; capability-first rule from `../research/local-discovery-sync-08.md` section 3.2 (verified basis).
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notices localized.

### PLAT-191 iOS version support

- **Parent / sub-features:** PLAT-020.
- **What it does:** Minimum iOS version and end-of-support behavior.
- **Rules and edge cases:**
  1. Minimum version proposal: iOS 16; below it the app does not install (proposal).
  2. iOS 17.4 local-network behavior (PLAT-020 rule 3) is handled by capability detection, not version gating (new rule).
  3. Warning and final-version notices mirror PLAT-190 rules 3 and 4.
  4. TestFlight builds carry their own expiry messaging, distinct from version support (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Notices.
- **Repo placement:** `apps/ios` (`unknown`: confirm module path).
- **Dependencies:** PLAT-020.
- **Acceptance:**
  - [ ] Capability detection drives 17.4 behavior.
  - [ ] Notices name dates.
- **Test plan:** Version walkthroughs.
- **Sources:** `../research/local-discovery-sync-08.md` section 3.1 (verified basis); floors are proposals.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notices localized.

### PLAT-192 Windows version support

- **Parent / sub-features:** PLAT-040.
- **What it does:** Minimum Windows version and servicing behavior.
- **Rules and edge cases:**
  1. Minimum version proposal: Windows 10 22H2; WebView2 runtime presence is checked at startup with an installer deep link when missing (proposal; WebView2 is the rendering dependency, unverified: confirm the webview stack chosen for the native shell).
  2. The updater covers all supported versions equally; no version-locked updates (PLAT-120).
  3. End-of-support follows PLAT-190 rules 3 and 4.
  4. The installer blocks below the floor with the floor named in its message; sideloading around the block lands on the same startup check (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** WebView2 missing prompt, notices.
- **Repo placement:** `apps/native/src-tauri` (existing).
- **Dependencies:** PLAT-040, PLAT-120.
- **Acceptance:**
  - [ ] Missing WebView2 produces a guided fix.
- **Test plan:** Clean-machine install test.
- **Sources:** Our proposal; webview stack unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Prompts localized.

### PLAT-193 macOS and Linux version support

- **Parent / sub-features:** PLAT-060.
- **What it does:** Minimum macOS version and Linux distribution expectations.
- **Rules and edge cases:**
  1. Minimum macOS proposal: macOS 13; below it the app does not install (proposal).
  2. Linux support targets the current LTS releases of the major distributions; anything else is best-effort with no blocking checks (new rule).
  3. Linux never hard-fails on an unknown distribution; it warns in the log and runs (new rule).
  4. End-of-support follows PLAT-190 rules 3 and 4 on both.
- **Data:** None.
- **API and events:** None.
- **UI:** Notices.
- **Repo placement:** `apps/native/src-tauri` (existing).
- **Dependencies:** PLAT-060.
- **Acceptance:**
  - [ ] Unknown Linux distributions warn and run.
- **Test plan:** Distribution walkthroughs.
- **Sources:** Our proposals.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notices localized.

### PLAT-194 Browser support

- **Parent / sub-features:** PLAT-080.
- **What it does:** Supported browsers and graceful degradation.
- **Rules and edge cases:**
  1. Supported: the last two major versions of Chrome, Edge, Firefox and Safari; everything else is best-effort (proposal).
  2. Feature detection drives every optional capability (service worker, install prompt, IndexedDB); no user-agent gating (PLAT-080 rule 1).
  3. An unsupported browser gets a notice naming what will not work, with the app download links; core reading still works where possible (new rule).
  4. JavaScript disabled gets a plain-language page explaining the app needs it; no blank screen (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Unsupported notice, no-JS page.
- **Repo placement:** `apps/web` (existing).
- **Dependencies:** PLAT-080.
- **Acceptance:**
  - [ ] No user-agent gating exists in code.
  - [ ] No-JS shows the explanation page.
- **Test plan:** Browser matrix walkthrough.
- **Sources:** Our proposal; feature-detection rule from PLAT-080.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notices localized.
