# 25. Platform specific: OS upgrade survival

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per OS-upgrade failure mode. Install and uninstall rules live in 30-install-and-uninstall; version support floors live in 14-version-support. These entries cover what an OS upgrade breaks and how the app recovers.

### PLAT-496 Windows feature update survival

- **Parent / sub-features:** 30-install-and-uninstall.
- **What it does:** Revalidation after a Windows feature update.
- **Rules and edge cases:**
  1. After a feature update, first launch re-validates firewall rules, startup registration and URL protocol handlers (new rule).
  2. A removed protocol handler re-registers silently; no user action (new rule).
  3. Feature updates never touch the vault directory (11-storage-locations) (new rule).
  4. The matrix (39-windows-deep-dive) tests the two most recent feature updates per release (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` Windows layer (`unknown`).
- **Dependencies:** 30-install-and-uninstall entries.
- **Acceptance:**
  - [ ] Handlers and registration survive feature updates.
- **Test plan:** In-place feature update on test VMs.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-497 macOS major upgrade survival

- **Parent / sub-features:** 30-install-and-uninstall.
- **What it does:** Revalidation after a macOS major upgrade.
- **Rules and edge cases:**
  1. After a macOS upgrade, first launch re-checks keychain access, login item registration and network entitlement state (new rule).
  2. A reset local-network or notification permission re-prompts with the education copy from folder 26, 18-first-run-education (new rule).
  3. The vault directory survives upgrades by staying in standard locations only (new rule).
  4. The matrix tests the current and previous macOS major versions per release (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Re-prompt dialogs.
- **Repo placement:** `apps/native/src-tauri` macOS layer (`unknown`).
- **Dependencies:** 30-install-and-uninstall entries.
- **Acceptance:**
  - [ ] Keychain and login items survive; reset permissions re-prompt.
- **Test plan:** In-place upgrade on the two supported versions.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Re-prompt copy localized.

### PLAT-498 iOS major upgrade permission revalidation

- **Parent / sub-features:** 09-permission-matrix.
- **What it does:** Permission re-checks after an iOS major upgrade.
- **Rules and edge cases:**
  1. iOS upgrades can reset or tighten local network and notification permissions; first launch after upgrade re-validates each (unverified per iOS version) (new rule).
  2. A lapsed local-network permission shows the PLAT-451 banner and pauses discovery per the DISC rules (new rule).
  3. Keychain items persist across upgrades via the accessibility attributes chosen in 22-security-hardening (new rule).
  4. The version matrix in 41-ios-version-deep-dive records post-upgrade results per area (new rule).
- **Data:** None.
- **API and events:** Permission status reads.
- **UI:** Banner per PLAT-451.
- **Repo placement:** `apps/native/` iOS layer (`unknown`).
- **Dependencies:** PLAT-451.
- **Acceptance:**
  - [ ] Post-upgrade lapses surface with the right banner.
- **Test plan:** Upgrade devices on the version matrix.
- **Sources:** Reset behavior unverified per version.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Banner text localized.

### PLAT-499 Android OTA behavior revalidation

- **Parent / sub-features:** 40-android-oem-variants.
- **What it does:** Revalidation after an Android OTA.
- **Rules and edge cases:**
  1. After an OTA, first launch re-reads battery-exemption state and notification settings (new rule).
  2. OEM OTAs that change background limits re-run the discovery smoke test silently and log results to diagnostics (new rule).
  3. Work profile and dual-app states re-validate per 40-android-oem-variants (new rule).
  4. The OEM matrix records OTA outcomes per device generation (new rule).
- **Data:** Smoke-test log lines.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` Android layer (`unknown`).
- **Dependencies:** PLAT-441.
- **Acceptance:**
  - [ ] Post-OTA states are re-read and logged.
- **Test plan:** OTA on matrix devices where available.
- **Sources:** OTA behavior unverified per OEM.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-500 Linux distro upgrade survival

- **Parent / sub-features:** 43-linux-distros.
- **What it does:** Revalidation after a distro upgrade.
- **Rules and edge cases:**
  1. Distro upgrades may swap desktop portals, theme engines and secret-service implementations; first launch re-probes all three (new rule).
  2. A missing secret service after upgrade falls back per 22-security-hardening rules and informs the user once (new rule).
  3. AppImage and package installs survive upgrades differently; install-format differences are documented in 30-install-and-uninstall (new rule).
  4. The distro matrix (43-linux-distros) adds post-upgrade runs for the reference distro per release (new rule).
- **Data:** None.
- **API and events:** Portal probes.
- **UI:** One-time fallback notice.
- **Repo placement:** `apps/native/src-tauri` Linux layer (`unknown`).
- **Dependencies:** 43-linux-distros entries.
- **Acceptance:**
  - [ ] Post-upgrade probes detect and absorb stack changes.
- **Test plan:** Distro upgrade on the reference VM.
- **Sources:** Portal behavior unverified per distro.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notice text localized.

### PLAT-501 Browser auto-update compatibility

- **Parent / sub-features:** 44-browsers-deep-dive.
- **What it does:** Staying compatible with evergreen browser updates.
- **Rules and edge cases:**
  1. Web and extension ship against the evergreen browsers in 44-browsers-deep-dive; auto-updates are assumed continuous (new rule).
  2. A breaking browser change detected by CI gets a mitigation in the web layer, never a user-facing workaround (new rule).
  3. Extension manifest changes from browser policy are tracked in 06-extension-cli-mcp (new rule).
  4. Beta-channel CI runs catch breaking changes one cycle early (proposal) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/web/` CI (`unknown`).
- **Dependencies:** 44-browsers-deep-dive entries.
- **Acceptance:**
  - [ ] Beta CI catches breakage before stable rollout.
- **Test plan:** Beta-channel CI lane.
- **Sources:** Beta lane is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-502 Post-upgrade revalidation sweep

- **Parent / sub-features:** PLAT-496, PLAT-497, PLAT-498, PLAT-499, PLAT-500.
- **What it does:** The shared first-launch sweep after any OS upgrade.
- **Rules and edge cases:**
  1. First launch after any OS upgrade runs a silent revalidation sweep: permissions, storage paths, protocol handlers, background capabilities (new rule).
  2. Sweep results write to diagnostics with platform and OS version, no personal data (aligns with the LSYN-040 privacy rules) (new rule).
  3. Any failed sweep item produces one consolidated notice, not one dialog per item (new rule).
  4. The sweep completes under 2 seconds (proposal) and never blocks first paint (new rule).
- **Data:** Sweep results in diagnostics.
- **API and events:** Diagnostics events.
- **UI:** One consolidated notice.
- **Repo placement:** Shared startup layer (`unknown`).
- **Dependencies:** PLAT-496 through PLAT-500.
- **Acceptance:**
  - [ ] Sweep is silent, fast and consolidated.
- **Test plan:** Forced sweep with induced failures.
- **Sources:** Time budget is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notice text localized.

### PLAT-503 Data format compatibility across upgrades

- **Parent / sub-features:** PLAT-502.
- **What it does:** Vault data stability across OS upgrades.
- **Rules and edge cases:**
  1. Vault formats stay readable across OS upgrades; OS changes never alter the on-disk format (new rule).
  2. File-provider or scoped-storage changes from the OS are absorbed in the platform storage layer, never by data migration (new rule).
  3. Format migrations, when needed, follow the migration rules in `packages/db` with new migration numbers assigned at implementation (new rule).
  4. The test matrix includes vaults created two app versions back, opened after an OS upgrade (proposal window) (new rule).
- **Data:** Vault files.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/db/src/` (`unknown`).
- **Dependencies:** PLAT-502.
- **Acceptance:**
  - [ ] Old vaults open after OS upgrades without migration.
- **Test plan:** Two-versions-back vault on upgraded OS.
- **Sources:** Window is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-504 Downgrade and rollback policy

- **Parent / sub-features:** 07-native-updater.
- **What it does:** What the app does about downgrades.
- **Rules and edge cases:**
  1. An OS downgrade is unsupported; the app neither blocks nor assists it (new rule).
  2. App rollback after an app upgrade follows the migration rules: older app versions never open newer-format vaults unless the format is unchanged (new rule).
  3. The updater (07-native-updater) never auto-downgrades (new rule).
  4. Support documentation states the rollback policy plainly (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` updater (`unknown`).
- **Dependencies:** 07-native-updater entries.
- **Acceptance:**
  - [ ] No auto-downgrade path exists.
- **Test plan:** Attempt downgrade install in test.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Documentation translated.

### PLAT-505 OS beta regression watch

- **Parent / sub-features:** PLAT-502.
- **What it does:** Testing on OS betas before they ship.
- **Rules and edge cases:**
  1. During each OS beta season, smoke tests run on the current beta of iOS, macOS, Windows and Android (new rule).
  2. Beta findings file as platform bugs tracked to release; a beta-only failure with an upstream report links that report (new rule).
  3. Shipping workarounds for beta bugs requires a revert plan for when the OS fix lands (new rule).
  4. Beta results append to the version matrices in files 39 through 43 (new rule).
- **Data:** Beta test records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** CI (`unknown`).
- **Dependencies:** PLAT-502.
- **Acceptance:**
  - [ ] Beta seasons produce tracked findings, not surprises at release.
- **Test plan:** Beta smoke schedule.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
