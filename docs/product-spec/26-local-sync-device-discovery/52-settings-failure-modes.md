# 26. Local sync: settings failure modes

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per settings failure mode. The sync settings spec lives in 11-settings; these entries cover corruption, conflicts, resets and policy locking.

### LSYN-135 Corrupt settings file recovery

- **Parent / sub-features:** 11-settings.
- **What it does:** When the settings store fails to parse.
- **Rules and edge cases:**
  1. An unparseable settings file backs itself up and resets to defaults, with a one-time notice (new rule).
  2. The backup copy is kept for diagnostics until the next successful write (new rule).
  3. Sync-critical settings (trust, device identity) never live in the plain settings file; they follow the key-store rules (aligns with DISC-097) (new rule).
  4. Partial corruption falls back per-key where the format allows, not a full reset (new rule).
- **Data:** Settings backup copy.
- **API and events:** None.
- **UI:** One-time notice.
- **Repo placement:** `packages/core/src/settings.ts` (`new`).
- **Dependencies:** 11-settings entries.
- **Acceptance:**
  - [ ] Corruption resets safely with notice and backup.
- **Test plan:** Truncated and garbage settings files.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notice localized.

### LSYN-136 Settings sync conflicts between devices

- **Parent / sub-features:** LSYN-135.
- **What it does:** Settings that sync and disagree across devices.
- **Rules and edge cases:**
  1. Only explicitly marked settings sync; the synced set is listed in 11-settings (new rule).
  2. Synced settings resolve last-writer-wins with the skew rules (LSYN-084) (new rule).
  3. Device-specific settings (paths, display density) never sync (new rule).
  4. A synced setting change applies live without restart (new rule).
- **Data:** Synced setting records.
- **API and events:** Setting-change events.
- **UI:** None.
- **Repo placement:** `packages/core/src/settings.ts` (`new`).
- **Dependencies:** LSYN-084, LSYN-135.
- **Acceptance:**
  - [ ] Synced set is explicit; conflicts resolve deterministically.
- **Test plan:** Concurrent setting changes on two devices.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-137 Settings reset on reinstall

- **Parent / sub-features:** LSYN-135.
- **What it does:** What survives reinstall.
- **Rules and edge cases:**
  1. Reinstall on the same device keeps the vault and trust store; settings reset to defaults (new rule).
  2. Uninstall removes app settings but never the vault directory unless the user chooses full removal (aligns with folder 25, 30-install-and-uninstall) (new rule).
  3. First run after reinstall offers the restore paths from LSYN-089 (new rule).
  4. Reinstall is detected by install ID change, logged in diagnostics (new rule).
- **Data:** Install ID.
- **API and events:** None.
- **UI:** First-run restore offer.
- **Repo placement:** `packages/core/src/settings.ts` (`new`).
- **Dependencies:** LSYN-089, LSYN-135.
- **Acceptance:**
  - [ ] Reinstall never deletes the vault silently.
- **Test plan:** Reinstall flow per platform.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** First-run strings localized.

### LSYN-138 Default changes across app versions

- **Parent / sub-features:** LSYN-135.
- **What it does:** When a new release changes a default.
- **Rules and edge cases:**
  1. Defaults change only for users who never touched the setting; explicit choices always win (new rule).
  2. Default changes list in release notes with migration notes (new rule).
  3. A default change never flips a security-relevant setting to weaker (new rule).
  4. Tracking of explicit-versus-default uses a per-setting flag, not value comparison (new rule).
- **Data:** Explicit-choice flags.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/settings.ts` (`new`).
- **Dependencies:** LSYN-135.
- **Acceptance:**
  - [ ] Explicit choices survive every upgrade.
- **Test plan:** Upgrade with mixed explicit and default settings.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Release notes localized.

### LSYN-139 Settings locked by enterprise policy

- **Parent / sub-features:** folder 25, 23-enterprise-policy.
- **What it does:** Sync settings under MDM control.
- **Rules and edge cases:**
  1. Policy-locked settings show as locked with a managed-by-organization hint (aligns with folder 25, 23-enterprise-policy) (new rule).
  2. Locked settings ignore sync from other devices; policy wins over LSYN-136 (new rule).
  3. Policy removal unlocks settings without changing their values (new rule).
  4. Locked-state display localizes like all settings UI (new rule).
- **Data:** Policy lock state.
- **API and events:** None.
- **UI:** Locked setting display.
- **Repo placement:** `packages/core/src/settings.ts` (`new`).
- **Dependencies:** LSYN-136.
- **Acceptance:**
  - [ ] Policy beats sync, always visibly.
- **Test plan:** MDM profile simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Locked hint localized.

### LSYN-140 Settings import and export

- **Parent / sub-features:** LSYN-135.
- **What it does:** Moving settings between devices by file.
- **Rules and edge cases:**
  1. Settings export excludes secrets and trust material (aligns with DISC-097) (new rule).
  2. Import validates schema and rejects unknown versions with a clear message (new rule).
  3. Importing over existing settings merges, explicit values winning per LSYN-138 (new rule).
  4. Exported files carry a format version for future-proofing (new rule).
- **Data:** Export file.
- **API and events:** None.
- **UI:** Import and export actions.
- **Repo placement:** `packages/core/src/settings.ts` (`new`).
- **Dependencies:** DISC-097, LSYN-135, LSYN-138.
- **Acceptance:**
  - [ ] Round-trip export-import preserves settings.
- **Test plan:** Export-import round trip.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Import errors localized.

### LSYN-141 Settings storage in the sandbox

- **Parent / sub-features:** LSYN-135.
- **What it does:** Where settings live per platform sandbox.
- **Rules and edge cases:**
  1. Settings live in the platform-appropriate store (plist, registry, gsettings, JSON file) per 11-storage-locations in folder 25 (new rule).
  2. Sandbox restrictions never require settings to move into the vault directory (new rule).
  3. Web app settings follow browser storage rules (folder 25, 36-web-storage-limits), including eviction risk (new rule).
  4. Settings writes are atomic per platform store conventions (new rule).
- **Data:** Settings stores.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/settings.ts` (`new`).
- **Dependencies:** LSYN-135.
- **Acceptance:**
  - [ ] Settings survive app updates in each store.
- **Test plan:** Upgrade persistence test per platform.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-142 Sync toggle edge cases

- **Parent / sub-features:** 11-settings.
- **What it does:** The master local-sync toggle under stress.
- **Rules and edge cases:**
  1. Toggling sync off ends sessions gracefully with checkpoints (LSYN-081) and stops discovery within 5 seconds (proposal) (new rule).
  2. Toggling on starts discovery and catch-up (LSYN-099) without restart (new rule).
  3. Rapid toggling debounces; state settles to the last position (new rule).
  4. The toggle state syncs per LSYN-136 only if marked synced; default is per-device (new rule).
- **Data:** Toggle state.
- **API and events:** Sync enable events.
- **UI:** Master toggle.
- **Repo placement:** `packages/core/src/local-sync/auto-sync.ts` (`new`).
- **Dependencies:** LSYN-081, LSYN-099, LSYN-136.
- **Acceptance:**
  - [ ] Toggle storms settle correctly.
- **Test plan:** Rapid toggle rig.
- **Sources:** Stop window is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Toggle strings localized.
